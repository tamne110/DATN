import { AppError } from '../utils/app-error.js';

export const notFoundHandler = (_req, _res, next) => {
  next(new AppError(404, 'Route not found'));
};

export const errorHandler = (error, _req, res, _next) => {
  console.error('[GLOBAL ERROR HANDLER]:', error);
  const statusCode = error.statusCode || 500;
  const message = error.message || 'Internal server error';

  if (error.code === 'P2002') {
    return res.status(409).json({
      success: false,
      message: 'Duplicate data violates unique constraint',
      details: error.meta,
    });
  }

  return res.status(statusCode).json({
    success: false,
    message,
    details: error.details || null,
  });
};
