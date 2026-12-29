import { SavedSearchModel } from '../models/savedSearch.model.js';
import { HttpError, assertFound } from '../utils/httpError.js';

export const SavedSearchService = {
  createSavedSearch: (userId, { name, criteria }) => SavedSearchModel.create(userId, name, criteria),
  getSavedSearchesForUser: (userId) => SavedSearchModel.findByUser(userId),
  async deleteSavedSearch(id, userId) {
    const search = assertFound(await SavedSearchModel.findById(id), 'Saved search not found');
    if (search.user_id !== userId) {
      throw new HttpError(403, 'You are not authorized to delete this saved search');
    }
    await SavedSearchModel.remove(id);
  },
};
