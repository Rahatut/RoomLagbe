import bcrypt from 'bcryptjs';
import { UserModel } from '../models/user.model.js';
import { ROLES } from '../constants/roles.js';
import { config } from '../config/env.js';
import { HttpError, requireFields } from '../utils/httpError.js';
import { signToken } from '../utils/jwt.js';

export const MIN_PASSWORD_LENGTH = 6;

export const assertValidPassword = (password) => {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw new HttpError(400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
  }
};

const toSessionUser = (user) => ({
  user_id: user.user_id,
  id: user.user_id,
  username: user.username,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  verification_status: user.verification_status,
});

export const AuthService = {
  async register({ username, password, name, email, phone, role, adminSecretKey }) {
    requireFields({ username, password, email }, ['username', 'password', 'email']);
    assertValidPassword(password);

    const normalizedRole = String(role || ROLES.STUDENT).toLowerCase();
    if (!Object.values(ROLES).includes(normalizedRole)) {
      throw new HttpError(400, 'Invalid role. Allowed roles: student, owner, admin');
    }
    if (normalizedRole === ROLES.ADMIN) {
      if (!config.adminSecretKey) throw new HttpError(403, 'Admin registration is disabled');
      if (adminSecretKey !== config.adminSecretKey) throw new HttpError(403, 'Invalid admin secret key');
    }

    if (await UserModel.findByUsername(username)) throw new HttpError(400, 'User already exists');
    if (await UserModel.findByEmail(email)) throw new HttpError(400, 'Email already in use');

    const user = await UserModel.create({
      username,
      password: await bcrypt.hash(password, 10),
      name,
      email,
      phone: phone || null, // '' would collide with the unique constraint
      role: normalizedRole,
    });
    return toSessionUser(user);
  },

  async login({ username, password }) {
    requireFields({ username, password }, ['username', 'password']);
    const user = await UserModel.findByUsername(username);
    if (!user || !(await bcrypt.compare(String(password), user.password))) {
      throw new HttpError(400, 'Invalid credentials');
    }
    const token = signToken({
      user_id: user.user_id,
      id: user.user_id,
      role: user.role,
      username: user.username,
    });
    return { token, user: toSessionUser(user) };
  },
};
