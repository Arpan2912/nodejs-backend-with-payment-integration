const authService = require('../modules/auth/auth.service');
const logger = require('../utils/logger');
const { sendError } = require('../utils/response');

/**
 * Authentication middleware
 * Validates JWT token and attaches user to request
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(res, {
        status: 401,
        code: 'UNAUTHORIZED',
        message: 'No token provided'
      });
    }

    const token = authHeader.replace('Bearer ', '');

    // Validate session
    const user = await authService.validateSession(token);

    if (!user) {
      return sendError(res, {
        status: 401,
        code: 'UNAUTHORIZED',
        message: 'Invalid or expired session'
      });
    }

    // Attach user to request
    req.user = user;
    req.token = token;

    next();
  } catch (error) {
    logger.error('Authentication middleware error:', error);
    return sendError(res, {
      status: 401,
      code: 'UNAUTHORIZED',
      message: error.message || 'Authentication failed'
    });
  }
}

/**
 * Optional authentication middleware
 * Validates token if present but doesn't require it
 */
async function optionalAuthenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.replace('Bearer ', '');
      const user = await authService.validateSession(token);
      
      if (user) {
        req.user = user;
        req.token = token;
      }
    }

    next();
  } catch (error) {
    // Continue without authentication
    next();
  }
}

module.exports = {
  authenticate,
  optionalAuthenticate
};
