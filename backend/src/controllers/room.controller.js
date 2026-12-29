import { RoomService } from '../services/room.service.js';

export const RoomController = {
  create: async (req, res) => res.status(201).json(await RoomService.createRoom(req.body ?? {}, req.user.id)),
  getByApartment: async (req, res) =>
    res.json(await RoomService.getRoomsByApartment(req.params.apartmentId)),
  getById: async (req, res) => res.json(await RoomService.getRoomById(req.params.id)),
  update: async (req, res) =>
    res.json(await RoomService.updateRoom(req.params.id, req.body ?? {}, req.user.id)),
  delete: async (req, res) => {
    const room = await RoomService.deleteRoom(req.params.id, req.user.id);
    res.json({ message: 'Room deleted successfully', room });
  },
};
