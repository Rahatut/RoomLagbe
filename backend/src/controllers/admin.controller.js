import { ApartmentModel } from '../models/apartment.model.js';
import { ListingModel } from '../models/listing.model.js';
import { UserModel } from '../models/user.model.js';
import { NotificationModel } from '../models/notification.model.js';
import { AnalyticsService } from '../services/analytics.service.js';
import { VERIFICATION_STATUS } from '../constants/listingStatus.js';
import { ROLES } from '../constants/roles.js';
import { assertFound } from '../utils/httpError.js';
import { toSafeUser } from '../utils/user.js';

const { VERIFIED, UNVERIFIED, PENDING } = VERIFICATION_STATUS;

const notify = (notification) =>
  NotificationModel.create(notification).catch((err) =>
    console.warn('Notification creation failed:', err.message)
  );

const withReason = (subject, reason) =>
  reason ? `${subject} was rejected: ${reason}` : `${subject} was rejected by admin.`;

const getPendingUsers = (role) => async (req, res) => {
  const users = await UserModel.findByVerificationStatus(PENDING, role);
  res.json(users.map(toSafeUser));
};

export const AdminController = {
  getPendingApartments: async (req, res) => res.json(await ApartmentModel.findPending()),

  approveApartment: async (req, res) => {
    const apartment = assertFound(
      await ApartmentModel.updateVerificationStatus(req.params.id, VERIFIED),
      'Apartment not found'
    );
    res.json({ message: 'Apartment approved', apartment });
  },

  rejectApartment: async (req, res) => {
    const reason = req.body?.reason;
    const apartment = assertFound(
      await ApartmentModel.updateVerificationStatus(req.params.id, UNVERIFIED),
      'Apartment not found'
    );
    notify({
      user_id: apartment.owner_id,
      type: 'verification_rejected',
      title: 'Apartment Rejected',
      message: withReason('Your apartment listing', reason),
      meta: { apartment_id: apartment.apartment_id },
    });
    res.json({ message: 'Apartment rejected', apartment, reason });
  },

  getPendingListings: async (req, res) => res.json(await ListingModel.findPending()),

  approveListing: async (req, res) => {
    const listing = assertFound(
      await ListingModel.updateVerificationStatus(req.params.id, VERIFIED),
      'Listing not found'
    );
    res.json({ message: 'Listing approved', listing });
  },

  rejectListing: async (req, res) => {
    const reason = req.body?.reason;
    const listing = assertFound(
      await ListingModel.updateVerificationStatus(req.params.id, UNVERIFIED),
      'Listing not found'
    );
    const { owner_id: ownerId } = await ListingModel.findWithOwner(req.params.id);
    notify({
      user_id: ownerId,
      type: 'verification_rejected',
      title: 'Listing Rejected',
      message: withReason('Your listing', reason),
      meta: { listing_id: listing.listing_id },
    });
    res.json({ message: 'Listing rejected', listing, reason });
  },

  getPendingStudents: getPendingUsers(ROLES.STUDENT),
  getPendingOwners: getPendingUsers(ROLES.OWNER),

  approveUser: async (req, res) => {
    const user = assertFound(
      await UserModel.updateVerificationStatus(req.params.id, VERIFIED),
      'User not found'
    );
    notify({
      user_id: user.user_id,
      type: 'verification_approved',
      title: 'Verification Approved',
      message: 'Your verification request has been approved.',
      meta: { user_id: user.user_id },
    });
    res.json({ message: 'User verification approved', user: toSafeUser(user) });
  },

  rejectUser: async (req, res) => {
    const user = assertFound(
      await UserModel.updateVerificationStatus(req.params.id, UNVERIFIED),
      'User not found'
    );
    res.json({ message: 'User verification rejected', user: toSafeUser(user) });
  },

  getAnalyticsSummary: async (req, res) => res.json(await AnalyticsService.getSummary()),
};
