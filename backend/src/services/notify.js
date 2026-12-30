import { NotificationModel } from '../models/notification.model.js';

/** Notifications never fail the request that triggered them. */
export const notify = (notification) =>
  NotificationModel.create(notification).catch((err) =>
    console.warn('Notification creation failed:', err.message)
  );
