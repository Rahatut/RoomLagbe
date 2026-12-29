import { AmenityService } from '../services/amenity.service.js';

export const AmenityController = {
  getAll: async (req, res) => res.json(await AmenityService.getAllAmenities()),
  create: async (req, res) =>
    res.status(201).json(await AmenityService.createAmenity(req.body?.name)),
  delete: async (req, res) => {
    await AmenityService.deleteAmenity(req.params.id);
    res.status(204).send();
  },

  getForApartment: async (req, res) =>
    res.json(await AmenityService.getAmenitiesForApartment(req.params.apartmentId)),
  addToApartment: async (req, res) => {
    const { apartmentId, amenityId } = req.params;
    await AmenityService.addAmenityToApartment(apartmentId, amenityId, req.user.id);
    res.status(201).send();
  },
  removeFromApartment: async (req, res) => {
    const { apartmentId, amenityId } = req.params;
    await AmenityService.removeAmenityFromApartment(apartmentId, amenityId, req.user.id);
    res.status(204).send();
  },

  getForRoom: async (req, res) => res.json(await AmenityService.getAmenitiesForRoom(req.params.roomId)),
  addToRoom: async (req, res) => {
    const { roomId, amenityId } = req.params;
    await AmenityService.addAmenityToRoom(roomId, amenityId, req.user.id);
    res.status(201).send();
  },
  removeFromRoom: async (req, res) => {
    const { roomId, amenityId } = req.params;
    await AmenityService.removeAmenityFromRoom(roomId, amenityId, req.user.id);
    res.status(204).send();
  },
};
