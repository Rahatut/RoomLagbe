import { request } from './api';

const amenityService = {
  getAll: () => request({ url: '/amenities' }),
  getByApartment: (id) => request({ url: `/amenities/apartment/${id}` }),
  getByRoom: (id) => request({ url: `/amenities/room/${id}` }),
};

export default amenityService;
