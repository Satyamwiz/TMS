import { Prisma } from '@prisma/client';
import logger from './logger.js';

export const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log error
  logger.error(err);

  // Prisma errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    // Unique constraint violation
    if (err.code === 'P2002') {
      const field = err.meta?.target?.[0];
      error.message = `${field} already exists`;
      error.statusCode = 400;
    }
    // Record not found
    else if (err.code === 'P2025') {
      error.message = 'Record not found';
      error.statusCode = 404;
    }
    // Foreign key constraint failed
    else if (err.code === 'P2003') {
      error.message = 'Related record not found';
      error.statusCode = 400;
    }
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    error.message = 'Invalid token';
    error.statusCode = 401;
  }

  if (err.name === 'TokenExpiredError') {
    error.message = 'Token expired';
    error.statusCode = 401;
  }

  // Validation errors
  if (err.name === 'ValidationError') {
    error.message = Object.values(err.errors).map(val => val.message).join(', ');
    error.statusCode = 400;
  }

  // Zod validation errors
  if (err.name === 'ZodError') {
    error.message = err.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
    error.statusCode = 400;
  }

  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || 'Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};