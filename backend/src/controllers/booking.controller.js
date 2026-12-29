import { BookingService } from '../services/booking.service.js';

export const BookingController = {
  create: async (req, res) =>
    res.status(201).json(await BookingService.createBooking(req.body ?? {}, req.user.id)),

  updateStatus: async (req, res) =>
    res.json(await BookingService.updateBookingStatus(req.params.id, req.body?.status, req.user.id)),

  getMyBookings: async (req, res) => res.json(await BookingService.getBookingsByStudent(req.user.id)),

  getOwnerBookings: async (req, res) => res.json(await BookingService.getBookingsByOwner(req.user.id)),

  getApprovedVisits: async (req, res) =>
    res.json(await BookingService.getApprovedVisits(req.params.listingId, req.query.date, req.user.id)),
};
