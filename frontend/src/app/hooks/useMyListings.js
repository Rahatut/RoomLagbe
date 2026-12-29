import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import listingService from '../services/listing.service';

/** The user's own listings with the close and remove actions used by both dashboards. */
export function useMyListings({ closeConfirm, closeSuccess }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingListingId, setDeletingListingId] = useState(null);
  const [closingListingId, setClosingListingId] = useState(null);

  useEffect(() => {
    listingService
      .getMine()
      .then(setListings)
      .catch((error) => toast.error(error.message || 'Failed to load your listings'))
      .finally(() => setLoading(false));
  }, []);

  const handleDeleteListing = async (listingId) => {
    if (!window.confirm('Remove this listing? It will be marked as deleted and hidden from search.')) return;
    setDeletingListingId(listingId);
    try {
      await listingService.deleteListing(listingId);
      setListings((prev) => prev.filter((l) => l.listing_id !== listingId));
      toast.success('Listing removed');
    } catch (error) {
      toast.error(error.message || 'Failed to remove listing');
    } finally {
      setDeletingListingId(null);
    }
  };

  const handleCloseListing = async (listingId) => {
    if (!window.confirm(closeConfirm)) return;
    setClosingListingId(listingId);
    try {
      await listingService.closeListing(listingId);
      setListings((prev) =>
        prev.map((l) => (l.listing_id === listingId ? { ...l, availability_status: 'closed' } : l))
      );
      toast.success(closeSuccess);
    } catch (error) {
      toast.error(error.message || 'Failed to close listing');
    } finally {
      setClosingListingId(null);
    }
  };

  return {
    listings,
    loading,
    deletingListingId,
    closingListingId,
    handleDeleteListing,
    handleCloseListing,
  };
}
