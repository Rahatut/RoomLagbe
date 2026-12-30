import { ApartmentModel } from '../models/apartment.model.js';
import { RoomModel } from '../models/room.model.js';
import { ListingModel } from '../models/listing.model.js';
import { HttpError, assertFound } from './httpError.js';

const assertOwner = (ownerId, userId, what) => {
  if (ownerId !== userId) throw new HttpError(403, `You are not authorized to modify this ${what}`);
};

export const requireOwnedApartment = async (apartmentId, userId) => {
  const apartment = assertFound(await ApartmentModel.findById(apartmentId), 'Apartment not found');
  assertOwner(apartment.owner_id, userId, 'apartment');
  return apartment;
};

/** A room may be managed by the student who posted it or by the apartment owner. */
export const requireOwnedRoom = async (roomId, userId) => {
  const room = assertFound(await RoomModel.findById(roomId), 'Room not found');
  if (room.std_id !== userId) await requireOwnedApartment(room.apartment_id, userId);
  return room;
};

export const requireOwnedListing = async (listingId, userId) => {
  const found = await ListingModel.findWithOwner(listingId);
  const listing = assertFound(found?.availability_status !== 'deleted' && found, 'Listing not found');
  assertOwner(listing.owner_id, userId, 'listing');
  return listing;
};
