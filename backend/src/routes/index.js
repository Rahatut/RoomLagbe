import { Router } from 'express';
import authRoutes from './auth.routes.js';
import listingRoutes from './listing.routes.js';
import apartmentRoutes from './apartment.routes.js';
import roomRoutes from './room.routes.js';
import bookingRoutes from './booking.routes.js';
import wishlistRoutes from './wishlist.routes.js';
import savedSearchRoutes from './savedSearch.routes.js';
import amenityRoutes from './amenity.routes.js';
import universityRoutes from './university.routes.js';
import locationRoutes from './location.routes.js';
import commuteRoutes from './commute.routes.js';
import userRoutes from './user.routes.js';
import adminRoutes from './admin.routes.js';
import notificationRoutes from './notification.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/listings', listingRoutes);
router.use('/apartments', apartmentRoutes);
router.use('/rooms', roomRoutes);
router.use('/bookings', bookingRoutes);
router.use('/wishlist', wishlistRoutes);
router.use('/saved-searches', savedSearchRoutes);
router.use('/amenities', amenityRoutes);
router.use('/universities', universityRoutes);
router.use('/locations', locationRoutes);
router.use('/commute', commuteRoutes);
router.use('/users', userRoutes);
router.use('/admin', adminRoutes);
router.use('/notifications', notificationRoutes);

export default router;
