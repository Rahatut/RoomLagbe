import { WishlistModel } from '../models/wishlist.model.js';
import { ListingModel } from '../models/listing.model.js';
import { ApartmentMetricsModel } from '../models/apartmentMetrics.model.js';
import { HttpError, assertFound } from '../utils/httpError.js';
import { isRejected } from '../utils/listing.js';

const syncCount = (apartmentId) =>
  ApartmentMetricsModel.syncWishlistCount(apartmentId).catch((err) =>
    console.warn('Wishlist count sync failed:', err.message)
  );

export const WishlistService = {
  async addToWishlist(userId, listingId) {
    const listing = assertFound(await ListingModel.findById(listingId), 'Listing not found');
    if (['deleted', 'closed'].includes(listing.availability_status) || isRejected(listing)) {
      throw new HttpError(400, 'This listing is no longer available');
    }
    const item = await WishlistModel.add(userId, listingId);
    syncCount(listing.metrics_apartment_id);
    return item;
  },

  async removeFromWishlist(userId, listingId) {
    const listing = await ListingModel.findById(listingId);
    await WishlistModel.remove(userId, listingId);
    if (listing) syncCount(listing.metrics_apartment_id);
  },

  getWishlistForUser: (userId) => WishlistModel.getByUser(userId),
  getTopWishlistedListings: () => WishlistModel.getTopWishlisted(),
};
