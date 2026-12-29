import { request } from './api';

const userService = {
  getProfile: () => request({ url: '/users/profile' }),
  updateProfile: (data) => request({ method: 'put', url: '/users/profile', data }),
  changePassword: (data) => request({ method: 'put', url: '/users/change-password', data }),
  submitVerification: (data) =>
    request({ method: 'post', url: '/users/verify', data, timeout: 60000 }),
};

export default userService;
