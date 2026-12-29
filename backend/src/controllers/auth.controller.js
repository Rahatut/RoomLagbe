import { AuthService } from '../services/auth.service.js';

export const register = async (req, res) => {
  const user = await AuthService.register(req.body ?? {});
  res.status(201).json({ message: 'User registered successfully', user });
};

export const login = async (req, res) => {
  const result = await AuthService.login(req.body ?? {});
  res.json({ message: 'Login successful', ...result });
};
