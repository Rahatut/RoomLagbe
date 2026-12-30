import { BookingModel } from '../models/booking.model.js';
import { ListingModel } from '../models/listing.model.js';
import { BOOKING_STATUS, LISTING_STATUS } from '../constants/listingStatus.js';
import { HttpError, assertFound, requireFields } from '../utils/httpError.js';
import { isRejected } from '../utils/listing.js';
import { withTransaction } from '../config/db.js';
import { notify } from './notify.js';

const isPast = (time) => time && new Date(time).getTime() <= Date.now();
const todayInDhaka = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });

const formatTime = (value) => new Date(value).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' });

export const BookingService = {
  async createBooking(data, studentId) {
    requireFields(data, ['listing_id']);
    const visitTime = data.visit_time || null;
    if (visitTime && Number.isNaN(Date.parse(visitTime))) throw new HttpError(400, 'Invalid visit_time');

    const startDate = data.start_date || data.booking_date || visitTime?.slice(0, 10);
    if (!startDate) throw new HttpError(400, 'start_date or visit_time is required');
    if (isPast(visitTime) || (!visitTime && startDate < todayInDhaka())) {
      throw new HttpError(400, 'Choose a visit time in the future');
    }

    const listing = assertFound(await ListingModel.findById(data.listing_id), 'Listing not found');
    if (listing.availability_status !== LISTING_STATUS.AVAILABLE || isRejected(listing)) {
      throw new HttpError(400, 'This listing is no longer available for booking');
    }
    if (listing.creator_id === studentId) {
      throw new HttpError(400, 'You cannot request a visit to your own listing');
    }

    // Check and insert under one lock, so simultaneous requests cannot take the same slot
    const booking = await withTransaction(async (db) => {
      await BookingModel.lockListing(data.listing_id, db);

      if (await BookingModel.hasPending(data.listing_id, studentId, db)) {
        throw new HttpError(400, 'You already have a pending visit request for this listing');
      }
      if (visitTime) {
        // Pending requests hold their slot too, so two students cannot queue for one time
        const conflict = await BookingModel.checkTimeConflict(data.listing_id, visitTime, null, db);
        if (conflict) {
          throw new HttpError(
            400,
            `This time slot is taken: a visit is requested or approved at ${formatTime(conflict.visit_time)}. ` +
              'Visits are blocked for 2 hours, so please choose a different time.'
          );
        }
      }

      return BookingModel.create(
        {
          listing_id: data.listing_id,
          std_id: studentId,
          start_date: startDate,
          end_date: data.end_date || startDate,
          visit_time: visitTime,
        },
        db
      );
    });

    const meta = { booking_id: booking.booking_id, listing_id: booking.listing_id };
    notify({
      user_id: studentId,
      type: 'visit_request_submitted',
      title: 'Visit Request Sent',
      message: 'Your room visit request has been sent successfully.',
      meta,
    });
    notify({
      user_id: listing.creator_id,
      type: 'visit_request_received',
      title: 'New Visit Request',
      message: 'A student has requested to visit your listing.',
      meta,
    });
    return booking;
  },

  async updateBookingStatus(bookingId, status, userId) {
    const { APPROVED, REJECTED, CANCELLED, PENDING } = BOOKING_STATUS;
    if (![APPROVED, REJECTED, CANCELLED].includes(status)) throw new HttpError(400, 'Invalid status update');

    const booking = assertFound(await BookingModel.findById(bookingId), 'Booking not found');
    const listing = assertFound(await ListingModel.findById(booking.listing_id), 'Listing not found');
    const cancelling = status === CANCELLED;

    if (cancelling && booking.std_id !== userId) {
      throw new HttpError(403, 'You can only cancel your own bookings');
    }
    if (!cancelling && listing.creator_id !== userId) {
      throw new HttpError(403, 'You are not authorized to update this booking');
    }

    // Students may also call off an approved visit that has not happened yet
    const canCancelApproved = cancelling && booking.status === APPROVED && !isPast(booking.visit_time);
    if (booking.status !== PENDING && !canCancelApproved) {
      throw new HttpError(400, `This request can no longer be changed (it is ${booking.status})`);
    }

    if (status === APPROVED) {
      if (isPast(booking.visit_time)) throw new HttpError(400, 'The requested visit time has already passed');
      if (booking.visit_time) {
        const conflict = await BookingModel.checkTimeConflict(booking.listing_id, booking.visit_time, bookingId);
        if (conflict) {
          throw new HttpError(
            400,
            `Another visit at ${formatTime(conflict.visit_time)} overlaps this one. ` +
              'Reject this request or ask the student to choose a different time.'
          );
        }
      }
    }

    // A visit request never changes the listing's availability
    const updated = await BookingModel.updateStatus(bookingId, status, booking.status);
    if (!updated) throw new HttpError(409, 'This request was just changed; reload and try again');

    const notice = {
      [APPROVED]: [booking.std_id, 'visit_request_approved', 'Visit Request Approved',
        'Your room visit request has been approved by the listing owner.'],
      [REJECTED]: [booking.std_id, 'visit_request_rejected', 'Visit Request Declined',
        'Your room visit request was declined by the listing owner.'],
      [CANCELLED]: [listing.creator_id, 'visit_cancelled', 'Visit Cancelled',
        'A student cancelled their visit request.'],
    }[status];
    const [user_id, type, title, message] = notice;
    notify({ user_id, type, title, message, meta: { booking_id: bookingId, listing_id: booking.listing_id } });
    return updated;
  },

  getBookingsByStudent: (studentId) => BookingModel.findByStudent(studentId),

  getBookingsByOwner: (ownerId) => BookingModel.findByOwner(ownerId),

  async getApprovedVisits(listingId, date, userId) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
      throw new HttpError(400, 'Date parameter is required (YYYY-MM-DD)');
    }
    const listing = assertFound(await ListingModel.findById(listingId), 'Listing not found');
    const visits = await BookingModel.getApprovedVisitsForDate(listingId, date);
    // Only the poster may see who is visiting
    if (listing.creator_id === userId) return visits;
    return visits.map(({ visit_time }) => ({ visit_time }));
  },
};
