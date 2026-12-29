import { ApartmentModel } from '../models/apartment.model.js';
import { assertFound, requireFields } from '../utils/httpError.js';

export const ApartmentService = {
  create: (data) => {
    requireFields(data, ['title']);
    return ApartmentModel.create(data);
  },
  getApartmentsByOwner: (ownerId) => ApartmentModel.findByOwner(ownerId),
  getApartmentById: async (id) => assertFound(await ApartmentModel.findById(id), 'Apartment not found'),
};
