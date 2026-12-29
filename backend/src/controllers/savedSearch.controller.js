import { SavedSearchService } from '../services/savedSearch.service.js';

export const SavedSearchController = {
  create: async (req, res) => {
    const { name, ...criteria } = req.body ?? {};
    res.status(201).json(await SavedSearchService.createSavedSearch(req.user.id, { name, criteria }));
  },
  getMySavedSearches: async (req, res) =>
    res.json(await SavedSearchService.getSavedSearchesForUser(req.user.id)),
  delete: async (req, res) => {
    await SavedSearchService.deleteSavedSearch(req.params.id, req.user.id);
    res.status(204).send();
  },
};
