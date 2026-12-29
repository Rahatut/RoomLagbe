import { RoomModel } from '../models/room.model.js';
import { HttpError, assertFound, requireFields } from '../utils/httpError.js';
import { requireOwnedApartment, requireOwnedRoom } from '../utils/ownership.js';

export const RoomService = {
  async createRoom(data, userId) {
    requireFields(data, ['apartment_id']);
    await requireOwnedApartment(data.apartment_id, userId);
    return RoomModel.create({ ...data, std_id: userId });
  },

  getRoomsByApartment: (apartmentId) => RoomModel.findByApartment(apartmentId),

  getRoomById: async (roomId) => assertFound(await RoomModel.findById(roomId), 'Room not found'),

  async updateRoom(roomId, data, userId) {
    const room = await requireOwnedRoom(roomId, userId);
    if (data.apartment_id && data.apartment_id !== room.apartment_id) {
      throw new HttpError(400, "Cannot change a room's apartment");
    }
    return (await RoomModel.update(roomId, data)) ?? room;
  },

  async deleteRoom(roomId, userId) {
    await requireOwnedRoom(roomId, userId);
    return RoomModel.remove(roomId);
  },
};
