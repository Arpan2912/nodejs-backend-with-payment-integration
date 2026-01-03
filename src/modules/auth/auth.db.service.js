const { User, UserProfile, UserSession, OTP, Role, UserRole } = require('../../models');
const logger = require('../../utils/logger');

class AuthDbService {
  /**
   * Find user by Google ID
   */
  async findUserByGoogleId(googleId) {
    try {
      const user = await User.findOne({ 
        where: { googleId },
        include: [{
          model: UserProfile,
          as: 'profile'
        }]
      });
      return user;
    } catch (error) {
      logger.error('Find user by Google ID error:', error);
      throw error;
    }
  }

  /**
   * Find user by email
   */
  async findUserByEmail(email) {
    try {
      const user = await User.findOne({ 
        where: { email },
        include: [{
          model: UserProfile,
          as: 'profile'
        }]
      });
      return user;
    } catch (error) {
      logger.error('Find user by email error:', error);
      throw error;
    }
  }

  /**
   * Find user by ID
   */
  async findUserById(userId) {
    try {
      const user = await User.findByPk(userId);
      return user;
    } catch (error) {
      logger.error('Find user by ID error:', error);
      throw error;
    }
  }

  /**
   * Find user by UUID
   */
  async findUserByUuid(uuid) {
    try {
      const user = await User.findOne({ 
        where: { uuid },
        include: [{
          model: UserProfile,
          as: 'profile'
        }]
      });
      return user;
    } catch (error) {
      logger.error('Find user by UUID error:', error);
      throw error;
    }
  }

  /**
   * Generate unique user ID (10 characters: USR + 7 random alphanumeric)
   */
  generateUserId() {
    const prefix = 'USR';
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let randomStr = '';
    for (let i = 0; i < 7; i++) {
      randomStr += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `${prefix}${randomStr}`;
  }

  /**
   * Create new user
   */
  async createUser(userData) {
    try {
      // Generate unique user_id if not provided
      if (!userData.userId) {
        let userId = this.generateUserId();
        let attempts = 0;
        
        // Ensure uniqueness (rare collision check)
        while (attempts < 5) {
          const existing = await User.findOne({ where: { userId } });
          if (!existing) break;
          userId = this.generateUserId();
          attempts++;
        }
        
        userData.userId = userId;
      }
      
      const user = await User.create(userData);
      return user;
    } catch (error) {
      logger.error('Create user error:', error);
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
   * Invalidate previous OTPs for user and purpose
   */
  async invalidatePreviousOTPs(userId, purpose) {
    try {
      await OTP.update(
        { isVerified: true },
        { where: { userId, purpose, isVerified: false } }
      );
    } catch (error) {
      logger.error('Invalidate previous OTPs error:', error);
      throw error;
    }
  }

  /**
   * Create OTP record
   */
  async createOTP(otpData) {
    try {
      const otpRecord = await OTP.create(otpData);
      return otpRecord;
    } catch (error) {
      logger.error('Create OTP error:', error);
      throw error;
    }
  }

  /**
   * Find OTP record
   */
  async findOTP(userId, otpCode, purpose) {
    try {
      const otpRecord = await OTP.findOne({
        where: {
          userId,
          otpCode,
          purpose,
          isVerified: false
        }
      });
      return otpRecord;
    } catch (error) {
      logger.error('Find OTP error:', error);
      throw error;
    }
  }

  /**
   * Mark OTP as verified
   */
  async markOTPAsVerified(otpId) {
    try {
      await OTP.update(
        { isVerified: true },
        { where: { id: otpId } }
      );
    } catch (error) {
      logger.error('Mark OTP as verified error:', error);
      throw error;
    }
  }

  /**
   * Invalidate all active sessions for user
   */
  async invalidateActiveSessions(userId) {
    try {
      await UserSession.update(
        { isActive: false },
        { where: { userId, isActive: true } }
      );
    } catch (error) {
      logger.error('Invalidate active sessions error:', error);
      throw error;
    }
  }

  /**
   * Create session
   */
  async createSession(sessionData) {
    try {
      const session = await UserSession.create(sessionData);
      return session;
    } catch (error) {
      logger.error('Create session error:', error);
      throw error;
    }
  }

  /**
   * Find session by token
   */
  async findSessionByToken(token) {
    try {
      const session = await UserSession.findOne({
        where: {
          token,
          isActive: true
        },
        include: [{
          model: User,
          as: 'user'
        }]
      });
      return session;
    } catch (error) {
      logger.error('Find session by token error:', error);
      throw error;
    }
  }

  /**
   * Invalidate session by token
   */
  async invalidateSessionByToken(token) {
    try {
      await UserSession.update(
        { isActive: false },
        { where: { token } }
      );
    } catch (error) {
      logger.error('Invalidate session by token error:', error);
      throw error;
    }
  }

  /**
   * Update user last login
   */
  async updateLastLogin(userId) {
    try {
      await User.update(
        { lastLoginAt: new Date() },
        { where: { id: userId } }
      );
    } catch (error) {
      logger.error('Update last login error:', error);
      throw error;
    }
  }

  /**
   * Find role by name
   */
  async findRoleByName(roleName) {
    try {
      const role = await Role.findOne({ where: { name: roleName } });
      return role;
    } catch (error) {
      logger.error('Find role by name error:', error);
      throw error;
    }
  }

  /**
   * Assign role to user
   * Deactivates all previous roles and creates a new active role assignment
   */
  async assignRoleToUser(userId, roleId, assignedBy = null) {
    try {
      // Deactivate all existing active roles for this user
      await UserRole.update(
        { isActive: false, updatedBy: assignedBy },
        { where: { userId, isActive: true } }
      );

      // Update user's current role_id
      await User.update(
        { roleId, updatedBy: assignedBy },
        { where: { id: userId } }
      );

      // Create new active role assignment for history
      const userRole = await UserRole.create({
        userId,
        roleId,
        isActive: true,
        createdBy: assignedBy
      });
      
      logger.info(`Role ${roleId} assigned to user ${userId}`);
      return userRole;
    } catch (error) {
      logger.error('Assign role to user error:', error);
      throw error;
    }
  }

  /**
   * Get user's current active role
   */
  async getUserActiveRole(userId) {
    try {
      const userRole = await UserRole.findOne({
        where: { userId, isActive: true },
        include: [{
          model: Role,
          as: 'role'
        }]
      });
      return userRole;
    } catch (error) {
      logger.error('Get user active role error:', error);
      throw error;
    }
  }

  /**
   * Get user with current active role
   */
  async findUserWithRoles(userId) {
    try {
      const user = await User.findByPk(userId, {
        include: [{
          model: Role,
          as: 'roles',
          through: { 
            attributes: ['assignedAt', 'isActive'],
            where: { isActive: true }
          }
        }]
      });
      return user;
    } catch (error) {
      logger.error('Find user with roles error:', error);
      throw error;
    }
  }

  /**
   * Get user role history
   */
  async getUserRoleHistory(userId) {
    try {
      const roleHistory = await UserRole.findAll({
        where: { userId },
        include: [{
          model: Role,
          as: 'role'
        }],
        order: [['createdAt', 'DESC']]
      });
      return roleHistory;
    } catch (error) {
      logger.error('Get user role history error:', error);
      throw error;
    }
  }
}

module.exports = new AuthDbService();
