import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

export const signToken = (payload) => jwt.sign(payload, config.jwtSecret, { expiresIn: '24h' });

export const verifyToken = (token) => jwt.verify(token, config.jwtSecret);
