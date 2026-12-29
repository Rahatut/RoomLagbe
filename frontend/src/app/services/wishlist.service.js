import { request } from './api';

const wishlistService = {
  getWishlist: () => request({ url: '/wishlist' }),
  addToWishlist: (listingId) => request({ method: 'post', url: '/wishlist', data: { listingId } }),
  removeFromWishlist: (listingId) => request({ method: 'delete', url: `/wishlist/${listingId}` }),
};

export default wishlistService;
