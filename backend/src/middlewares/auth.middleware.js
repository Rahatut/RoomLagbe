import { verifyToken } from '../utils/jwt.js';
import { HttpError } from '../utils/httpError.js';

export const authenticate = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Authentication token required');

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }

  const id = decoded.user_id || decoded.id;
  req.user = { ...decoded, id, user_id: id };
  next();
};

export const authorize = (allowedRoles) => (req, res, next) => {
  if (!allowedRoles.includes(req.user?.role)) {
    throw new HttpError(403, 'Access denied', { requiredRole: allowedRoles });
  }
  next();
};
