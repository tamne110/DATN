import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';
import { tokenUtil } from '../utils/token.util.js';

export const requireRoles = (allowedRoles) => (req, _res, next) => {
  let role = req.headers['x-user-role'];
  let userId = req.headers['x-user-id'];

  // Thử trích xuất từ Bearer token nếu headers tùy chỉnh bị thiếu (phổ biến khi gửi file)
  const authHeader = req.headers['authorization'];
  if ((!role || !userId) && authHeader?.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const decoded = tokenUtil.verifyToken(token, env.jwtAccessSecret);
    if (decoded) {
      role = decoded.role;
      userId = decoded.sub;
    }
  }

  role = String(role || '').toUpperCase();
  console.log(`[AUTH] Path: ${req.path} | Role: ${role} | ID: ${userId}`);

  if (!role) {
    return next(new AppError(401, 'Missing authentication (x-user-role or Authorization)'));
  }

  if (!allowedRoles.includes(role)) {
    return next(new AppError(403, 'You do not have permission to access this resource'));
  }

  req.auth = {
    role,
    userId: userId || null,
  };

  return next();
};
