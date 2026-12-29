import { NotificationModel } from '../models/notification.model.js';
import { assertFound } from '../utils/httpError.js';

export const NotificationController = {
  getMine: async (req, res) => res.json(await NotificationModel.findByUser(req.user.id)),
  markRead: async (req, res) =>
    res.json(
      assertFound(
        await NotificationModel.markAsRead(req.params.id, req.user.id),
        'Notification not found'
      )
    ),
  markAllRead: async (req, res) => {
    const updated = await NotificationModel.markAllAsRead(req.user.id);
    res.json({ updated: updated.length });
  },
};
