import { ListingModel } from '../models/listing.model.js';
import { ApartmentModel } from '../models/apartment.model.js';
import { RoomModel } from '../models/room.model.js';
import { AmenityModel } from '../models/amenity.model.js';
import { ListingPhotoModel } from '../models/listingPhoto.model.js';
import { ApartmentMetricsModel } from '../models/apartmentMetrics.model.js';
import { BookingModel } from '../models/booking.model.js';
import { notify } from './notify.js';
import { FairRentService } from './fairRent.service.js';
import { uploadFile } from './storage.service.js';
import { withTransaction } from '../config/db.js';
import { config } from '../config/env.js';
import { LISTING_STATUS } from '../constants/listingStatus.js';
import { ROLES } from '../constants/roles.js';
import { HttpError, assertFound, requireFields } from '../utils/httpError.js';
import { requireOwnedApartment, requireOwnedListing, requireOwnedRoom } from '../utils/ownership.js';

const assertPostingRules = (listingType, role) => {
  if (!['apartment', 'room_share'].includes(listingType)) {
    throw new HttpError(400, "listing_type must be 'apartment' or 'room_share'");
  }
  if (role === ROLES.OWNER && listingType !== 'apartment') {
    throw new HttpError(403, 'Owners can only create apartment listings (whole flat)');
  }
  if (role === ROLES.STUDENT && listingType !== 'room_share') {
    throw new HttpError(403, 'Students can only create room_share listings (individual rooms)');
  }
};

const resolvePrice = (body, apartment) => {
  const total = Number(body.price_total ?? apartment?.price_total);
  const occupancy = Number(body.max_occupancy ?? apartment?.max_occupancy);
  const derived = total > 0 && occupancy > 0 ? Math.ceil(total / occupancy) : undefined;
  const price = Number(body.price_per_person || apartment?.price_per_person || derived);
  if (!Number.isFinite(price) || price <= 0) {
    throw new HttpError(400, 'Provide price_per_person, or price_total and max_occupancy');
  }
  return price;
};

const refreshFairRent = (apartmentId) =>
  FairRentService.calculateAndStoreFairRentScore(apartmentId).catch((err) =>
    console.warn('Fair rent calculation failed:', err.message)
  );

// Visit requests make no sense once a listing is off the market
const closeOpenVisits = async (listingId) => {
  for (const booking of await BookingModel.closeOpenForListing(listingId)) {
    notify({
      user_id: booking.std_id,
      type: 'listing_unavailable',
      title: 'Visit Called Off',
      message: 'The listing is no longer available, so your visit request was closed.',
      meta: { booking_id: booking.booking_id, listing_id: listingId },
    });
  }
};

// 'deleted' is only reachable through remove()
const EDITABLE_STATUSES = Object.values(LISTING_STATUS).filter((status) => status !== LISTING_STATUS.DELETED);

export const ListingService = {
  search: (filters) => ListingModel.findAll(filters),

  getByUser: (userId) => ListingModel.findByUser(userId),

  async getDetails(id) {
    const listing = await ListingModel.findById(id);
    if (!listing || listing.availability_status === LISTING_STATUS.DELETED) {
      throw new HttpError(404, 'Listing not found');
    }

    // Non-blocking view count
    ApartmentMetricsModel.incrementViewCount(listing.metrics_apartment_id).catch((err) =>
      console.warn('View count increment failed:', err.message)
    );

    const photos = await ListingPhotoModel.getByListing(id);
    const urls = photos.map((photo) => photo.photo_url).filter(Boolean);
    return {
      ...listing,
      photos: urls,
      thumbnail: photos.find((photo) => photo.is_thumbnail)?.photo_url || urls[0] || null,
    };
  },

  /**
   * Creates a listing plus, when needed, its apartment, room and amenity links.
   * Everything is written in one transaction so a failure leaves no orphan rows.
   */
  async create(body, user) {
    const { listing_type: listingType } = body;
    assertPostingRules(listingType, user.role);
    const isRoomShare = listingType === 'room_share';

    let room = null;
    let apartment = null;
    if (isRoomShare && body.room_id) room = await requireOwnedRoom(body.room_id, user.id);
    else if (body.apartment_id) apartment = await requireOwnedApartment(body.apartment_id, user.id);
    else requireFields(body, ['title']);

    const price = resolvePrice(body, apartment ?? room);
    const amenities = Array.isArray(body.amenities) ? body.amenities : [];

    const { listing, apartmentId } = await withTransaction(async (db) => {
      let apartmentId = room?.apartment_id ?? apartment?.apartment_id;
      if (!apartmentId) {
        // A student posting a room share is recorded as the apartment's owner
        const created = await ApartmentModel.create(
          { ...body, price_per_person: price, owner_id: user.id, creator_role: user.role },
          db
        );
        apartmentId = created.apartment_id;
      }

      let roomId = room?.room_id;
      if (isRoomShare && !roomId) {
        const created = await RoomModel.create(
          {
            apartment_id: apartmentId,
            std_id: user.id,
            room_name: body.room_name || body.title || 'Shared Room',
            capacity: body.max_occupancy || 1,
            price_per_person: price,
            women_only: body.women_only,
          },
          db
        );
        roomId = created.room_id;
      }

      const listing = await ListingModel.create(
        {
          apartment_id: isRoomShare ? null : apartmentId,
          room_id: isRoomShare ? roomId : null,
          listing_type: listingType,
          price_per_person: price,
          women_only: body.women_only,
        },
        db
      );

      for (const amenityId of amenities) {
        if (isRoomShare) await AmenityModel.addRoomAmenity(roomId, amenityId, db);
        else await AmenityModel.addApartmentAmenity(apartmentId, amenityId, db);
      }
      return { listing, apartmentId };
    });

    if (!isRoomShare) refreshFairRent(apartmentId);
    return listing;
  },

  async update(id, changes, userId) {
    const listing = await requireOwnedListing(id, userId);
    const { availability_status: status, price_per_person: price } = changes;
    if (status != null && !EDITABLE_STATUSES.includes(status)) {
      throw new HttpError(400, `availability_status must be one of: ${EDITABLE_STATUSES.join(', ')}`);
    }
    if (price != null && !(Number(price) > 0)) throw new HttpError(400, 'price_per_person must be above 0');

    const updated = assertFound(await ListingModel.update(id, changes), 'Listing not found');
    if (status != null && status !== LISTING_STATUS.AVAILABLE) await closeOpenVisits(id);
    if (changes.price_per_person && listing.listing_type === 'apartment') refreshFairRent(listing.apartment_id);
    return updated;
  },

  async remove(id, userId) {
    await requireOwnedListing(id, userId);
    await ListingModel.setAvailability(id, LISTING_STATUS.DELETED);
    await closeOpenVisits(id);
  },

  async close(id, userId) {
    const listing = await requireOwnedListing(id, userId);
    if (listing.availability_status !== LISTING_STATUS.AVAILABLE) {
      throw new HttpError(400, `Listing is already ${listing.availability_status}`);
    }
    await ListingModel.setAvailability(id, LISTING_STATUS.CLOSED);
    await closeOpenVisits(id);
  },

  async addPhotos(listingId, files, userId) {
    if (!listingId) throw new HttpError(400, 'listingId is required');
    if (files.length === 0) throw new HttpError(400, 'No files uploaded');
    await requireOwnedListing(listingId, userId);

    const existing = await ListingPhotoModel.getByListing(listingId);
    let needsThumbnail = !existing.some((photo) => photo.is_thumbnail);

    const saved = [];
    for (const file of files) {
      const url = await uploadFile(config.listingPhotosBucket, listingId, file);
      saved.push(await ListingPhotoModel.add(listingId, url, needsThumbnail));
      needsThumbnail = false;
    }
    return saved;
  },
};
