const logger = require('../../utils/logger');
const usersDbService = require('./users.db.service');

class UserService {
  /**
   * Get user profile
   */
  async getUserProfile(userId) {
    try {
      const user = await usersDbService.findUserById(userId);

      if (!user) {
        throw new Error('User not found');
      }

      return user;
    } catch (error) {
      logger.error('Get user profile error:', error);
      throw error;
    }
  }

  /**
   * Update user profile
   */
  async updateUserProfile(userId, updateData) {
    try {
      const user = await usersDbService.findUserByIdFull(userId);

      if (!user) {
        throw new Error('User not found');
      }

      // Only allow updating specific fields
      const allowedFields = ['name', 'mobile'];
      const filteredData = {};
      
      allowedFields.forEach(field => {
        if (updateData[field] !== undefined) {
          filteredData[field] = updateData[field];
        }
      });

      const updatedUser = await usersDbService.updateUser(userId, filteredData);

      logger.info(`User profile updated: ${userId}`);
      return updatedUser;
    } catch (error) {
      logger.error('Update user profile error:', error);
      throw error;
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(userId) {
    try {
      const user = await usersDbService.findUserByIdFull(userId);
      return user;
    } catch (error) {
      logger.error('Get user by ID error:', error);
      throw error;
    }
  }

  /**
   * Update user role
   */
  async updateUserRole(userId, role) {
    try {
      const user = await usersDbService.findUserByIdFull(userId);

      if (!user) {
        throw new Error('User not found');
      }

      const updatedUser = await usersDbService.updateUserRole(userId, role);

      logger.info(`User role updated: ${userId} -> ${role}`);
      return updatedUser;
    } catch (error) {
      logger.error('Update user role error:', error);
      throw error;
    }
  }
}

module.exports = new UserService();
