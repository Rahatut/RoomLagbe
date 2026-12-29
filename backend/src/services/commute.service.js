import { CommuteModel } from '../models/commute.model.js';
import { ListingModel } from '../models/listing.model.js';
import { UniversityModel } from '../models/university.model.js';
import { calculateDistance } from '../utils/distance.js';
import { assertFound, requireFields } from '../utils/httpError.js';

const WALKING_SPEED_KMH = 5;

export const CommuteService = {
  /** Straight-line estimate between a listing and a university. */
  async calculate(listingId, universityId) {
    requireFields({ listingId, universityId }, ['listingId', 'universityId']);
    const listing = assertFound(await ListingModel.findById(listingId), 'Listing not found');
    const university = assertFound(await UniversityModel.findById(universityId), 'University not found');

    // NUMERIC columns arrive from pg as strings
    const distance = calculateDistance(
      Number(listing.latitude),
      Number(listing.longitude),
      Number(university.latitude),
      Number(university.longitude)
    );
    const walkingMinutes = Math.round((distance / WALKING_SPEED_KMH) * 60);
    return CommuteModel.upsert(listingId, universityId, distance.toFixed(2), walkingMinutes);
  },
};
