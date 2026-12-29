import { request } from './api';

const notificationService = {
  getMyNotifications: () => request({ url: '/notifications/my' }),
  markAsRead: (id) => request({ method: 'patch', url: `/notifications/${id}/read` }),
  markAllAsRead: () => request({ method: 'patch', url: '/notifications/read-all' }),
};

export default notificationService;
