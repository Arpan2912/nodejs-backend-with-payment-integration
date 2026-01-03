const logger = require('../utils/logger');
const { prepareError } = require('../utils/response');

/**
 * Global error handler middleware
 */
function errorHandler(err, req, res, next) {
  logger.error('Error:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method
  });

  // Sequelize validation error
  if (err.name === 'SequelizeValidationError') {
    return res.status(400).json(
      prepareError({
        code: 'VALIDATION_ERROR',
        message: 'Database validation error',
        errors: err.errors.map(e => ({
          field: e.path,
          message: e.message
        }))
      })
    );
  }

  // Sequelize unique constraint error
  if (err.name === 'SequelizeUniqueConstraintError') {
    return res.status(400).json(
      prepareError({
        code: 'DUPLICATE_ERROR',
        message: 'Resource already exists'
      })
    );
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json(
      prepareError({
        code: 'INVALID_TOKEN',
        message: 'Invalid token'
      })
    );
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json(
      prepareError({
        code: 'TOKEN_EXPIRED',
        message: 'Token expired'
      })
    );
  }

  // Default error
  res.status(err.statusCode || 500).json(
    prepareError({
      code: err.code || 'INTERNAL_ERROR',
      message: err.message || 'Internal server error',
      errors: err.errors
    })
  );
}

/**
 * 404 handler
 */
function notFoundHandler(req, res) {
  res.status(404).json(
    prepareError({
      code: 'NOT_FOUND',
      message: 'Resource not found'
    })
  );
}

module.exports = {
  errorHandler,
  notFoundHandler
};
