import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const tokenUtil = {
  generateAccessToken(payload) {
    return jwt.sign(
      { 
        sub: payload.id, 
        role: payload.role,
        type: 'ACCESS' 
      },
      env.jwtAccessSecret,
      { expiresIn: env.jwtAccessExpire }
    );
  },

  generateRefreshToken(payload) {
    return jwt.sign(
      { 
        sub: payload.id, 
        role: payload.role,
        type: 'REFRESH' 
      },
      env.jwtRefreshSecret,
      { expiresIn: env.jwtRefreshExpire }
    );
  },

  verifyToken(token, secret) {
    try {
      return jwt.verify(token, secret);
    } catch (error) {
      return null;
    }
  }
};
