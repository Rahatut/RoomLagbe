import { AmenityModel } from '../models/amenity.model.js';
import { requireFields } from '../utils/httpError.js';
import { requireOwnedApartment, requireOwnedRoom } from '../utils/ownership.js';

export const AmenityService = {
  getAllAmenities: () => AmenityModel.findAll(),
  createAmenity: (name) => {
    requireFields({ name }, ['name']);
    return AmenityModel.create(name);
  },
  deleteAmenity: (id) => AmenityModel.remove(id),

  getAmenitiesForApartment: (apartmentId) => AmenityModel.findByApartment(apartmentId),
  async addAmenityToApartment(apartmentId, amenityId, userId) {
    await requireOwnedApartment(apartmentId, userId);
    await AmenityModel.addApartmentAmenity(apartmentId, amenityId);
  },
  async removeAmenityFromApartment(apartmentId, amenityId, userId) {
    await requireOwnedApartment(apartmentId, userId);
    await AmenityModel.removeApartmentAmenity(apartmentId, amenityId);
  },

  getAmenitiesForRoom: (roomId) => AmenityModel.findByRoom(roomId),
  async addAmenityToRoom(roomId, amenityId, userId) {
    await requireOwnedRoom(roomId, userId);
    await AmenityModel.addRoomAmenity(roomId, amenityId);
  },
  async removeAmenityFromRoom(roomId, amenityId, userId) {
    await requireOwnedRoom(roomId, userId);
    await AmenityModel.removeRoomAmenity(roomId, amenityId);
  },
};
