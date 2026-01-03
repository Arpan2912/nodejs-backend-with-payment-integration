const { User, Role } = require('../../models');
const logger = require('../../utils/logger');

class UsersDbService {
  /**
   * Find user by ID
   */
  async findUserById(userId) {
    try {
      const user = await User.findByPk(userId, {
        attributes: ['uuid', 'userId', 'email', 'name', 'mobile', 'isEmailVerified', 'isMobileVerified', 'isActive', 'createdAt'],
        include: [
          {
            model: Role,
            as: 'currentRole',
            attributes: ['uuid', 'name', 'description']
          }
        ]
      });
      return user;
    } catch (error) {
      logger.error('Find user by ID error:', error);
      throw error;
    }
  }

  /**
   * Find user by ID (full details)
   */
  async findUserByIdFull(userId) {
    try {
      const user = await User.findByPk(userId);
      return user;
    } catch (error) {
      logger.error('Find user by ID full error:', error);
      throw error;
    }
  }

  /**
   * Update user
   */
  async updateUser(userId, updateData) {
    try {
      const user = await User.findByPk(userId);

      if (!user) {
        throw new Error('User not found');
      }

      await user.update(updateData);
      return user;
    } catch (error) {
      logger.error('Update user error:', error);
      throw error;
    }
  }

  /**
   * Update user role
   */
  async updateUserRole(userId, role) {
    try {
      await User.update(
        { role },
        { where: { id: userId } }
      );
      return this.findUserByIdFull(userId);
    } catch (error) {
      logger.error('Update user role error:', error);
      throw error;
    }
  }
}

module.exports = new UsersDbService();
