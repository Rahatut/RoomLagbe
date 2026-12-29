import { UserService } from '../services/user.service.js';

export const UserController = {
  getProfile: async (req, res) => res.json(await UserService.getProfile(req.user.id)),
  updateProfile: async (req, res) => res.json(await UserService.updateProfile(req.user.id, req.body ?? {})),
  getById: async (req, res) => res.json(await UserService.getVisibleUser(req.params.id, req.user)),

  changePassword: async (req, res) => {
    await UserService.changePassword(req.user.id, req.body ?? {});
    res.json({ message: 'Password changed successfully' });
  },

  submitVerification: async (req, res) => {
    const user = await UserService.submitVerification(req.user, req.body ?? {}, req.files ?? {});
    res.json({ message: 'Verification info submitted', user });
  },
};
