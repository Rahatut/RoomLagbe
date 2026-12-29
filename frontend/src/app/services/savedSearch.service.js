import { request } from './api';

const savedSearchService = {
  getAll: () => request({ url: '/saved-searches' }),
  create: (data) => request({ method: 'post', url: '/saved-searches', data }),
  delete: (id) => request({ method: 'delete', url: `/saved-searches/${id}` }),
};

export default savedSearchService;
