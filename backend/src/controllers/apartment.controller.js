import { ApartmentService } from '../services/apartment.service.js';

export const ApartmentController = {
  create: async (req, res) => {
    const data = { ...req.body, owner_id: req.user.id, creator_role: req.user.role };
    res.status(201).json(await ApartmentService.create(data));
  },
  getMyApartments: async (req, res) => res.json(await ApartmentService.getApartmentsByOwner(req.user.id)),
  getById: async (req, res) => res.json(await ApartmentService.getApartmentById(req.params.id)),
};
