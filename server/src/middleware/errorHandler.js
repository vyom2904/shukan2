import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(error, _req, res, _next) {
  let status = error.status || 500;
  let message = error.message || 'Something went wrong';

  if (error.name === 'ValidationError') {
    status = 400;
    message = Object.values(error.errors)
      .map((item) => item.message)
      .join(', ');
  } else if (error.name === 'CastError') {
    status = 400;
    message = 'Invalid request data';
  } else if (error.code === 11000) {
    status = 409;
    const field = Object.keys(error.keyPattern || {})[0] || 'value';
    message =
      field === 'phone'
        ? 'An account with this phone number already exists'
        : field === 'vehicleNumber'
          ? 'This vehicle number is already registered'
          : 'This record already exists';
  }

  if (status >= 500) console.error('[error]', error);

  res.status(status).json({
    error: message,
    ...(error.details ? { details: error.details } : {}),
    ...(status >= 500 && !env.isProduction ? { stack: error.stack } : {}),
  });
}
