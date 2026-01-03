const userService = require('./users.service');
const logger = require('../../utils/logger');
const { sendSuccess, sendError } = require('../../utils/response');

class UserController {
  /**
   * Get current user profile
   */
  async getProfile(req, res) {
    try {
      const userId = req.user.id;
      const user = await userService.getUserProfile(userId);

      // Format response to exclude internal id
      const userData = {
        uuid: user.uuid,
        userId: user.userId,
        email: user.email,
        name: user.name,
        mobile: user.mobile,
        isEmailVerified: user.isEmailVerified,
        isMobileVerified: user.isMobileVerified,
        isActive: user.isActive,
        role: user.currentRole ? {
          uuid: user.currentRole.uuid,
          name: user.currentRole.name,
          description: user.currentRole.description
        } : null,
        createdAt: user.createdAt
      };

      return sendSuccess(res, {
        data: userData
      });
    } catch (error) {
      logger.error('Get profile controller error:', error);
      return sendError(res, {
        status: 404,
        code: 'USER_NOT_FOUND',
        message: error.message
      });
    }
  }

  /**
   * Update current user profile
   */
  async updateProfile(req, res) {
    try {
      const userId = req.user.id;
      const updateData = req.body;

      const user = await userService.updateUserProfile(userId, updateData);

      return sendSuccess(res, {
        message: 'Profile updated successfully',
        data: user
      });
    } catch (error) {
      logger.error('Update profile controller error:', error);
      return sendError(res, {
        status: 400,
        code: 'UPDATE_FAILED',
        message: error.message
      });
    }
  }
}

module.exports = new UserController();
