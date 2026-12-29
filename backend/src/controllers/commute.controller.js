import { CommuteService } from '../services/commute.service.js';

export const CommuteController = {
  calculate: async (req, res) =>
    res.json(await CommuteService.calculate(req.query.listingId, req.query.universityId)),
};
