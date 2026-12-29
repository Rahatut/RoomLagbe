import { config } from '../config/env.js';

// PostgreSQL error codes caused by bad client input
const DB_ERRORS = {
  '22P02': [400, 'Invalid identifier or value'],
  '22007': [400, 'Invalid date or time'],
  '22008': [400, 'Date or time out of range'],
  '22003': [400, 'Number out of range'],
  '23502': [400, 'A required value is missing'],
  '23503': [409, 'The record is referenced by, or refers to, a record that prevents this action'],
  '23505': [409, 'A record with these details already exists'],
  '23514': [400, 'A value is not allowed'],
};

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  let statusCode = err.statusCode || err.status || 500;
  let message = err.message;

  if (DB_ERRORS[err.code]) [statusCode, message] = DB_ERRORS[err.code];
  else if (err.name === 'MulterError') statusCode = 400;

  if (statusCode >= 500) {
    console.error(err);
    if (!err.statusCode) message = 'Internal Server Error';
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...err.extra,
    ...(config.nodeEnv === 'development' && statusCode >= 500 && { stack: err.stack }),
  });
};
