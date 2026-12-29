import { WishlistService } from '../services/wishlist.service.js';
import { requireFields } from '../utils/httpError.js';

export const WishlistController = {
  add: async (req, res) => {
    requireFields(req.body, ['listingId']);
    const item = await WishlistService.addToWishlist(req.user.id, req.body.listingId);
    // The model returns nothing when the item was already saved
    if (item) res.status(201).json(item);
    else res.json({ message: 'Item already in wishlist.' });
  },
  remove: async (req, res) => {
    await WishlistService.removeFromWishlist(req.user.id, req.params.listingId);
    res.status(204).send();
  },
  getMyWishlist: async (req, res) => res.json(await WishlistService.getWishlistForUser(req.user.id)),
  getTopWishlisted: async (req, res) => res.json(await WishlistService.getTopWishlistedListings()),
};
