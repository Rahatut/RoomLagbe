import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';

/** Wishlist state and toggle for one listing, shared by the card and details page. */
export function useWishlistToggle(listing) {
  const navigate = useNavigate();
  const { currentUser, addToWishlist, removeFromWishlist, isInWishlist } = useApp();
  const listingId = listing?.listing_id;
  const isWishlisted = isInWishlist(listingId);
  // Only visitors and students who did not post the listing see the button
  const canWishlist =
    !currentUser || (currentUser.role === 'student' && currentUser.user_id !== listing?.creator_id);

  const toggle = async (event) => {
    event?.stopPropagation();
    if (!currentUser) {
      toast.info('Please login to add items to wishlist');
      navigate('/login');
      return;
    }
    try {
      await (isWishlisted ? removeFromWishlist : addToWishlist)(listingId);
      toast.success(isWishlisted ? 'Removed from wishlist' : 'Added to wishlist');
    } catch (error) {
      toast.error(error.message || 'Could not update wishlist');
    }
  };

  return { isWishlisted, canWishlist, toggle };
}
