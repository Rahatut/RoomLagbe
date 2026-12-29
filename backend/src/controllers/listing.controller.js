import { ListingService } from '../services/listing.service.js';

export const ListingController = {
  getAll: async (req, res) => res.json(await ListingService.search(req.query)),
  getById: async (req, res) => res.json(await ListingService.getDetails(req.params.id)),
  getMine: async (req, res) => res.json(await ListingService.getByUser(req.user.id)),
  create: async (req, res) => res.status(201).json(await ListingService.create(req.body ?? {}, req.user)),
  update: async (req, res) =>
    res.json(await ListingService.update(req.params.id, req.body ?? {}, req.user.id)),

  delete: async (req, res) => {
    await ListingService.remove(req.params.id, req.user.id);
    res.json({ message: 'Listing deleted successfully' });
  },

  close: async (req, res) => {
    await ListingService.close(req.params.id, req.user.id);
    res.json({ message: 'Listing marked as closed — tenant found!' });
  },

  addPhotos: async (req, res) => {
    const listingId = req.body?.listingId || req.query.listingId;
    const photos = await ListingService.addPhotos(listingId, req.files ?? [], req.user.id);
    res.json({ message: 'Photos uploaded', photos });
  },
};
