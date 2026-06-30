/**
 * Enhanced Error Handling System
 * Provides consistent error responses and logging
 */

// Custom error class
export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.timestamp = new Date().toISOString();
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      error: {
        message: this.message,
        code: this.code,
        statusCode: this.statusCode,
        timestamp: this.timestamp
      }
    };
  }
}

// Specific error types
export class ValidationError extends AppError {
  constructor(message, errors = {}) {
    super(message, 400, 'VALIDATION_ERROR');
    this.errors = errors;
  }

  toJSON() {
    return {
      error: {
        message: this.message,
        code: this.code,
        statusCode: this.statusCode,
        errors: this.errors,
        timestamp: this.timestamp
      }
    };
  }
}

export class AuthenticationError extends AppError {
  constructor(message = 'Authentication failed') {
    super(message, 401, 'AUTHENTICATION_ERROR');
  }
}

export class AuthorizationError extends AppError {
  constructor(message = 'Access denied') {
    super(message, 403, 'AUTHORIZATION_ERROR');
  }
}

export class NotFoundError extends AppError {
  constructor(resource = 'Resource') {
    super(`${resource} not found`, 404, 'NOT_FOUND');
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource already exists') {
    super(message, 409, 'CONFLICT');
  }
}

// Error logging utility
export const logError = (error, context = {}) => {
  const errorLog = {
    timestamp: new Date().toISOString(),
    level: error.statusCode >= 500 ? 'ERROR' : 'WARN',
    message: error.message,
    code: error.code,
    statusCode: error.statusCode,
    stack: process.env.NODE_ENV === 'production' ? undefined : error.stack,
    context
  };

  // In production, send to external logging service
  if (process.env.NODE_ENV === 'production') {
    // TODO: Integrate with Sentry, DataDog, or similar
    console.error(JSON.stringify(errorLog));
  } else {
    console.error(errorLog);
  }

  return errorLog;
};

// Express error handling middleware
export const errorHandler = (err, req, res, next) => {
  // Handle async errors
  if (err instanceof Error && !(err instanceof AppError)) {
    logError(new AppError(err.message, 500, 'INTERNAL_ERROR'), {
      path: req.path,
      method: req.method,
      userAgent: req.get('user-agent')
    });

    return res.status(500).json({
      error: {
        message: process.env.NODE_ENV === 'production' 
          ? 'Internal server error' 
          : err.message,
        code: 'INTERNAL_ERROR'
      }
    });
  }

  // Handle AppError
  if (err instanceof AppError) {
    logError(err, {
      path: req.path,
      method: req.method
    });

    return res.status(err.statusCode).json(err.toJSON());
  }

  // Handle Multer errors
  if (err.name === 'MulterError') {
    if (err.code === 'FILE_TOO_LARGE') {
      return res.status(413).json({
        error: {
          message: 'File too large',
          code: 'FILE_TOO_LARGE'
        }
      });
    }

    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(413).json({
        error: {
          message: 'Too many files',
          code: 'LIMIT_FILE_COUNT'
        }
      });
    }
  }

  // Default error response
  res.status(500).json({
    error: {
      message: 'An unexpected error occurred',
      code: 'INTERNAL_ERROR'
    }
  });
};

// Async error wrapper for route handlers
export const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Request validation middleware wrapper
export const validateRequest = (validationFn) => {
  return (req, res, next) => {
    try {
      const result = validationFn(req);
      if (!result.valid) {
        throw new ValidationError('Validation failed', result.errors);
      }
      next();
    } catch (error) {
      next(error);
    }
  };
};

export default {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  logError,
  errorHandler,
  asyncHandler,
  validateRequest
};
