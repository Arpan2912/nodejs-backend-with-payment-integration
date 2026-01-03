const permissionService = require('../modules/permissions/permissions.service');
const logger = require('../utils/logger');
const { sendError } = require('../utils/response');

/**
 * Permission middleware factory
 * Checks if user has required permission
 */
function requirePermission(permission) {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return sendError(res, {
          status: 401,
          code: 'UNAUTHORIZED',
          message: 'Authentication required'
        });
      }

      const hasPermission = permissionService.hasPermission(req.user.role, permission);

      if (!hasPermission) {
        logger.warn(`Permission denied for user ${req.user.id}: ${permission}`);
        return sendError(res, {
          status: 403,
          code: 'FORBIDDEN',
          message: 'Insufficient permissions'
        });
      }

      next();
    } catch (error) {
      logger.error('Permission middleware error:', error);
      return sendError(res, {
        status: 500,
        code: 'INTERNAL_ERROR',
        message: 'Permission check failed'
      });
    }
  };
}

/**
 * Require any of the permissions
 */
function requireAnyPermission(permissions) {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return sendError(res, {
          status: 401,
          code: 'UNAUTHORIZED',
          message: 'Authentication required'
        });
      }

      const hasPermission = permissionService.hasAnyPermission(req.user.role, permissions);

      if (!hasPermission) {
        logger.warn(`Permission denied for user ${req.user.id}: ${permissions.join(', ')}`);
        return sendError(res, {
          status: 403,
          code: 'FORBIDDEN',
          message: 'Insufficient permissions'
        });
      }

      next();
    } catch (error) {
      logger.error('Permission middleware error:', error);
      return sendError(res, {
        status: 500,
        code: 'INTERNAL_ERROR',
        message: 'Permission check failed'
      });
    }
  };
}

/**
 * Require specific role
 */
function requireRole(role) {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return sendError(res, {
          status: 401,
          code: 'UNAUTHORIZED',
          message: 'Authentication required'
        });
      }

      if (req.user.role !== role) {
        logger.warn(`Role check failed for user ${req.user.id}: required ${role}, has ${req.user.role}`);
        return sendError(res, {
          status: 403,
          code: 'FORBIDDEN',
          message: 'Insufficient permissions'
        });
      }

      next();
    } catch (error) {
      logger.error('Role middleware error:', error);
      return sendError(res, {
        status: 500,
        code: 'INTERNAL_ERROR',
        message: 'Role check failed'
      });
    }
  };
}

module.exports = {
  requirePermission,
  requireAnyPermission,
  requireRole
};
