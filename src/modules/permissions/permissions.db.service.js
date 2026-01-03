const { Role, Permission } = require('../../models');
const logger = require('../../utils/logger');

class PermissionsDbService {
  /**
   * Find role by name
   */
  async findRoleByName(roleName) {
    try {
      const role = await Role.findOne({
        where: { name: roleName }
      });
      return role;
    } catch (error) {
      logger.error('Find role by name error:', error);
      throw error;
    }
  }

  /**
   * Find all roles
   */
  async findAllRoles() {
    try {
      const roles = await Role.findAll();
      return roles;
    } catch (error) {
      logger.error('Find all roles error:', error);
      throw error;
    }
  }

  /**
   * Create role
   */
  async createRole(roleData) {
    try {
      const role = await Role.create(roleData);
      return role;
    } catch (error) {
      logger.error('Create role error:', error);
      throw error;
    }
  }

  /**
   * Find permission by name
   */
  async findPermissionByName(permissionName) {
    try {
      const permission = await Permission.findOne({
        where: { name: permissionName }
      });
      return permission;
    } catch (error) {
      logger.error('Find permission by name error:', error);
      throw error;
    }
  }

  /**
   * Find all permissions
   */
  async findAllPermissions() {
    try {
      const permissions = await Permission.findAll();
      return permissions;
    } catch (error) {
      logger.error('Find all permissions error:', error);
      throw error;
    }
  }

  /**
   * Create permission
   */
  async createPermission(permissionData) {
    try {
      const permission = await Permission.create(permissionData);
      return permission;
    } catch (error) {
      logger.error('Create permission error:', error);
      throw error;
    }
  }

  /**
   * Get role permissions
   */
  async getRolePermissions(roleId) {
    try {
      const role = await Role.findByPk(roleId, {
        include: [{
          model: Permission,
          as: 'permissions',
          through: { attributes: [] }
        }]
      });
      return role;
    } catch (error) {
      logger.error('Get role permissions error:', error);
      throw error;
    }
  }

  /**
   * Assign permission to role
   */
  async assignPermissionToRole(roleId, permissionId) {
    try {
      const role = await Role.findByPk(roleId);
      await role.addPermission(permissionId);
      return role;
    } catch (error) {
      logger.error('Assign permission to role error:', error);
      throw error;
    }
  }

  /**
   * Remove permission from role
   */
  async removePermissionFromRole(roleId, permissionId) {
    try {
      const role = await Role.findByPk(roleId);
      await role.removePermission(permissionId);
      return role;
    } catch (error) {
      logger.error('Remove permission from role error:', error);
      throw error;
    }
  }
}

module.exports = new PermissionsDbService();
