import { request } from './api';

const listingService = {
  /** Filters: location_id, listing_type, min_price, max_price, women_only */
  getAll: (params = {}) => request({ url: '/listings', params }),
  getById: (id) => request({ url: `/listings/${id}` }),
  getMine: () => request({ url: '/listings/mine' }),
  create: (data) => request({ method: 'post', url: '/listings', data }),
  update: (id, data) => request({ method: 'put', url: `/listings/${id}`, data }),
  deleteListing: (id) => request({ method: 'delete', url: `/listings/${id}` }),
  closeListing: (id) => request({ method: 'patch', url: `/listings/${id}/close` }),

  uploadPhotos(listingId, files) {
    const data = new FormData();
    data.append('listingId', listingId);
    files.forEach((file) => data.append('photos', file));
    return request({
      method: 'post',
      url: '/listings/photos',
      params: { listingId },
      data,
      timeout: 60000,
    });
  },
};

export default listingService;
