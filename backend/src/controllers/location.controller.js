import { LocationModel } from '../models/location.model.js';
import { requireFields } from '../utils/httpError.js';

export const LocationController = {
  getAll: async (req, res) => res.json(await LocationModel.findAll()),
  create: async (req, res) => {
    requireFields(req.body, ['area_name', 'latitude', 'longitude']);
    res.status(201).json(await LocationModel.create(req.body));
  },
};
