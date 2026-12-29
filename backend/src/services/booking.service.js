import { BookingModel } from '../models/booking.model.js';
import { ListingModel } from '../models/listing.model.js';
import { NotificationModel } from '../models/notification.model.js';
import { BOOKING_STATUS, LISTING_STATUS } from '../constants/listingStatus.js';
import { HttpError, assertFound, requireFields } from '../utils/httpError.js';

// Notifications never fail the request that triggered them
const notify = (notification) =>
  NotificationModel.create(notification).catch((err) =>
    console.warn('Notification creation failed:', err.message)
  );

const formatTime = (value) => new Date(value).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' });

export const BookingService = {
  async createBooking(data, studentId) {
    requireFields(data, ['listing_id']);
    const visitTime = data.visit_time || null;
    if (visitTime && Number.isNaN(Date.parse(visitTime))) throw new HttpError(400, 'Invalid visit_time');

    const startDate = data.start_date || data.booking_date || visitTime?.slice(0, 10);
    if (!startDate) throw new HttpError(400, 'start_date or visit_time is required');

    const listing = assertFound(await ListingModel.findById(data.listing_id), 'Listing not found');
    if (listing.availability_status !== LISTING_STATUS.AVAILABLE) {
      throw new HttpError(400, 'This listing is no longer available for booking');
    }
    if (listing.creator_id === studentId) {
      throw new HttpError(400, 'You cannot request a visit to your own listing');
    }

    if (visitTime) {
      // Pending requests hold their slot too, so two students cannot queue for one time
      const conflict = await BookingModel.checkTimeConflict(data.listing_id, visitTime);
      if (conflict) {
        throw new HttpError(
          400,
          `This time slot is taken: a visit is requested or approved at ${formatTime(conflict.visit_time)}. ` +
            'Visits are blocked for 2 hours, so please choose a different time.'
        );
      }
    }

    const booking = await BookingModel.create({
      listing_id: data.listing_id,
      std_id: studentId,
      start_date: startDate,
      end_date: data.end_date || startDate,
      visit_time: visitTime,
    });

    notify({
      user_id: studentId,
      type: 'visit_request_submitted',
      title: 'Visit Request Sent',
      message: 'Your room visit request has been sent successfully.',
      meta: { booking_id: booking.booking_id, listing_id: booking.listing_id },
    });
    return booking;
  },

  async updateBookingStatus(bookingId, status, userId) {
    const { APPROVED, REJECTED, CANCELLED, PENDING } = BOOKING_STATUS;
    if (![APPROVED, REJECTED, CANCELLED].includes(status)) throw new HttpError(400, 'Invalid status update');

    const booking = assertFound(await BookingModel.findById(bookingId), 'Booking not found');

    if (status === CANCELLED) {
      if (booking.std_id !== userId) throw new HttpError(403, 'You can only cancel your own bookings');
    } else {
      const listing = assertFound(await ListingModel.findById(booking.listing_id), 'Listing not found');
      if (listing.creator_id !== userId) {
        throw new HttpError(403, 'You are not authorized to update this booking');
      }
    }
    if (booking.status !== PENDING) {
      throw new HttpError(400, `Only pending bookings can be changed (this one is ${booking.status})`);
    }

    if (status === APPROVED && booking.visit_time) {
      const conflict = await BookingModel.checkTimeConflict(booking.listing_id, booking.visit_time, bookingId);
      if (conflict) {
        throw new HttpError(
          400,
          `Another visit at ${formatTime(conflict.visit_time)} overlaps this one. ` +
            'Reject this request or ask the student to choose a different time.'
        );
      }
    }

    // A visit request never changes the listing's availability
    const updated = await BookingModel.updateStatus(bookingId, status);

    if (status === APPROVED) {
      notify({
        user_id: booking.std_id,
        type: 'visit_request_approved',
        title: 'Visit Request Approved',
        message: 'Your room visit request has been approved by the listing owner.',
        meta: { booking_id: bookingId, listing_id: booking.listing_id },
      });
    }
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
