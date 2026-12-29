import { UniversityModel } from '../models/university.model.js';

export const UniversityController = {
  getAll: async (req, res) => res.json(await UniversityModel.findAll()),
};
