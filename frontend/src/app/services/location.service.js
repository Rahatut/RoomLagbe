import { request } from './api';

const locationService = {
  getAll: () => request({ url: '/locations' }),
};

export default locationService;
