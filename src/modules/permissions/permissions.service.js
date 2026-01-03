const { Role, Permission } = require('../../models');
const logger = require('../../utils/logger');

// Define role-permission mappings
const ROLE_PERMISSIONS = {
  FREE: ['read:profile', 'update:profile'],
  SUBSCRIBED: ['read:profile', 'update:profile', 'access:premium', 'read:premium_data'],
  ADMIN: ['read:profile', 'update:profile', 'access:premium', 'read:premium_data', 'manage:users', 'manage:subscriptions', 'manage:payments']
};

class PermissionService {
  /**
   * Get permissions for a role
   */
  getPermissionsForRole(role) {
    return ROLE_PERMISSIONS[role] || [];
  }

  /**
   * Check if user has permission
   */
  hasPermission(userRole, requiredPermission) {
    const permissions = this.getPermissionsForRole(userRole);
    return permissions.includes(requiredPermission);
  }

  /**
   * Check if user has any of the permissions
   */
  hasAnyPermission(userRole, requiredPermissions) {
    const permissions = this.getPermissionsForRole(userRole);
    return requiredPermissions.some(permission => permissions.includes(permission));
  }

  /**
   * Check if user has all permissions
   */
  hasAllPermissions(userRole, requiredPermissions) {
    const permissions = this.getPermissionsForRole(userRole);
    return requiredPermissions.every(permission => permissions.includes(permission));
  }

  /**
   * Seed roles and permissions (for initial setup)
   */
  async seedRolesAndPermissions() {
    try {
      // Create roles
      const roles = ['FREE', 'SUBSCRIBED', 'ADMIN'];
      
      for (const roleName of roles) {
        await Role.findOrCreate({
          where: { name: roleName },
          defaults: {
            description: `${roleName} role`
          }
        });
      }

      // Create permissions
      const permissions = [
        { name: 'read:profile', resource: 'profile', action: 'read', description: 'Read user profile' },
        { name: 'update:profile', resource: 'profile', action: 'update', description: 'Update user profile' },
        { name: 'access:premium', resource: 'premium', action: 'access', description: 'Access premium features' },
        { name: 'read:premium_data', resource: 'premium_data', action: 'read', description: 'Read premium data' },
        { name: 'manage:users', resource: 'users', action: 'manage', description: 'Manage users' },
        { name: 'manage:subscriptions', resource: 'subscriptions', action: 'manage', description: 'Manage subscriptions' },
        { name: 'manage:payments', resource: 'payments', action: 'manage', description: 'Manage payments' }
      ];

      for (const perm of permissions) {
        await Permission.findOrCreate({
          where: { name: perm.name },
          defaults: perm
        });
      }

      logger.info('Roles and permissions seeded successfully');
      return true;
    } catch (error) {
      logger.error('Seed roles and permissions error:', error);
      throw error;
    }
  }
}

module.exports = new PermissionService();
