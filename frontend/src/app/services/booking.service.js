import { request } from './api';

const bookingService = {
  create: (data) => request({ method: 'post', url: '/bookings', data }),
  getMyBookings: () => request({ url: '/bookings/student' }),
  getOwnerBookings: () => request({ url: '/bookings/owner' }),
  updateStatus: (id, status) =>
    request({ method: 'patch', url: `/bookings/${id}/status`, data: { status } }),
};

export default bookingService;
