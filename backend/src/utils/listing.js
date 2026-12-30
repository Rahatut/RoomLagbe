/** True when an admin rejected the listing or its apartment. */
export const isRejected = (listing) =>
  listing.verification_status === 'unverified' || listing.apartment_verification_status === 'unverified';
