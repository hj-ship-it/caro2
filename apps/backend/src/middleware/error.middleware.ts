import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/api-error';
import { logger } from '../utils/logger';
import { Prisma } from '@prisma/client';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let error = err;

  // Handle Prisma errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    error = handlePrismaError(err);
  }

  // Handle Prisma validation errors
  if (err instanceof Prisma.PrismaClientValidationError) {
    error = new ApiError(400, 'Invalid data provided');
  }

  // Handle API errors
  if (error instanceof ApiError) {
    const statusCode = error.statusCode || 500;
    const message = error.message || 'Something went wrong';

    // Log error
    if (statusCode >= 500) {
      logger.error('Server error:', {
        message: error.message,
        stack: error.stack,
        url: req.url,
        method: req.method,
      });
    }

    return res.status(statusCode).json({
      success: false,
      message,
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack }),
    });
  }

  // Handle unknown errors
  logger.error('Unknown error:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
  });

  res.status(500).json({
    success: false,
    message: 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && {
      error: err.message,
      stack: err.stack
    }),
  });
};

/**
 * Handle Prisma-specific errors
 */
const handlePrismaError = (err: Prisma.PrismaClientKnownRequestError): ApiError => {
  switch (err.code) {
    case 'P2002':
      // Unique constraint violation
      const field = (err.meta?.target as string[])?.join(', ') || 'field';
      return new ApiError(409, `${field} already exists`);

    case 'P2025':
      // Record not found
      return new ApiError(404, 'Record not found');

    case 'P2003':
      // Foreign key constraint violation
      return new ApiError(400, 'Invalid reference');

    case 'P2014':
      // Relation constraint violation
      return new ApiError(400, 'Cannot delete record with existing relations');

    default:
      return new ApiError(500, 'Database error');
  }
};

/**
 * Not found handler
 */
export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
};
