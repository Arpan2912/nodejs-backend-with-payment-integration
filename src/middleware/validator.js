const logger = require('../utils/logger');
const { sendError } = require('../utils/response');

/**
 * Validation middleware
 * Validates request body against Joi schema
 */
function validateRequest(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      logger.warn('Validation error:', errors);

      return sendError(res, {
        status: 400,
        code: 'VALIDATION_ERROR',
        message: 'Invalid request data',
        errors
      });
    }

    // Replace request body with validated value
    req.body = value;
    next();
  };
}

module.exports = {
  validateRequest
};
