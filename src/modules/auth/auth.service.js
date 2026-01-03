const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../../config/env');
const logger = require('../../utils/logger');
const smsService = require('../../utils/sms');
const emailService = require('../../utils/email');
const authDbService = require('./auth.db.service');

class AuthService {
  /**
   * Google OAuth login - Step 1 of Auth Flow
   * User must provide mobile number after successful Google authentication
   */
  async googleLogin(googleProfile) {
    try {
      const { id, email, name } = googleProfile;

      let user = await authDbService.findUserByGoogleId(id);

      // Check if user is blocked
      if (user && user.isBlocked) {
        logger.warn(`Blocked user ${user.id} attempting login.`);
        throw new Error('You are blocked by admin. Please contact administrator.');
      }

      // Check if user is soft deleted
      if (user && user.isDeleted) {
        logger.info(`Soft deleted user ${user.id} attempting login. Creating new account.`);
        user = null; // Treat as new user
      }

      // Check if user is inactive and reactivate
      if (user && !user.isActive) {
        logger.info(`Inactive user ${user.id} attempting login. Reactivating account.`);
        user = await authDbService.updateUser(user.id, { isActive: true });
      }

      if (!user) {
        user = await authDbService.findUserByEmail(email);
        
        // Check if found user by email is blocked
        if (user && user.isBlocked) {
          logger.warn(`Blocked user with email ${email} attempting login.`);
          throw new Error('You are blocked by admin. Please contact administrator.');
        }
        
        // Check if found user by email is soft deleted
        if (user && user.isDeleted) {
          logger.info(`Soft deleted user with email ${email} found. Creating new account.`);
          user = null; // Treat as new user
        }
        
        // Check if found user by email is inactive and reactivate
        if (user && !user.isActive) {
          logger.info(`Inactive user with email ${email} found. Reactivating account.`);
          user = await authDbService.updateUser(user.id, { isActive: true });
        }
        
        if (user && !user.isDeleted) {
          // Link Google account to existing active user
          user = await authDbService.updateUser(user.id, { googleId: id });
        } else {
          // Get FREE role first
          const freeRole = await authDbService.findRoleByName('FREE');
          
          // Create new user from Google profile
          user = await authDbService.createUser({
            email,
            name,
            googleId: id,
            isEmailVerified: true, // Google verified
            isMobileVerified: false, // Mobile verification required
            isActive: true,
            isDeleted: false,
            isBlocked: false,
            roleId: freeRole ? freeRole.id : null
          });

          // Assign FREE role to new user (for history tracking)
          if (freeRole) {
            await authDbService.assignRoleToUser(user.id, freeRole.id);
            logger.info(`Assigned FREE role to new user ${user.id}`);
          }
        }
      }

      logger.info(`User authenticated via Google: ${user.id}`);
      return user;
    } catch (error) {
      logger.error('Google login error:', error);
      throw error;
    }
  }

  /**
   * Capture mobile number after Google login - Step 2 of Auth Flow
   * Send OTP to mobile number for verification
   */
  async captureMobileNumber(userId, mobileNumber) {
    try {
      const user = await authDbService.findUserById(userId);
      
      if (!user) {
        throw new Error('User not found');
      }

      // Format phone number to E.164 format
      const formattedPhone = smsService.formatPhoneNumber(mobileNumber);

      // Update mobile number
      await authDbService.updateUser(userId, { mobile: formattedPhone });

      // Generate OTP for mobile verification
      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + config.OTP_EXPIRY_MINUTES);
      
      const otp = await this.generateOTP(userId, 'MOBILE_VERIFICATION', expiresAt);

      // Send OTP via SMS
      try {
        await smsService.sendOTP(formattedPhone, otp, config.OTP_EXPIRY_MINUTES);
        logger.info(`OTP sent via SMS to ${formattedPhone} for user ${userId}`);
      } catch (smsError) {
        logger.error('Failed to send OTP via SMS:', smsError);
        // Don't throw error if SMS fails in development
        if (config.NODE_ENV !== 'development') {
          throw new Error('Failed to send OTP. Please try again.');
        }
      }

      // Also send OTP via email if user has email
      if (user.email) {
        try {
          const userName = user.profile?.fullName || 'User';
          await emailService.sendOTP(user.email, otp, userName, config.OTP_EXPIRY_MINUTES);
          logger.info(`OTP sent via email to ${user.email} for user ${userId}`);
        } catch (emailError) {
          logger.error('Failed to send OTP via email:', emailError);
          // Don't throw error if email fails - SMS is primary
        }
      }

      logger.info(`Mobile number captured and OTP sent for user ${userId}`);
      return otp;
    } catch (error) {
      logger.error('Capture mobile number error:', error);
      throw error;
    }
  }

  /**
   * Register a new user (deprecated - use Google OAuth instead)
   */
  async register(userData) {
    try {
      const { email, password, name, mobile } = userData;

      // Check if user already exists
      const existingUser = await authDbService.findUserByEmail(email);
      if (existingUser) {
        throw new Error('User already exists with this email');
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create user
      const user = await authDbService.createUser({
        email,
        password: hashedPassword,
        name,
        mobile,
        role: 'FREE',
        isVerified: false,
        isMobileVerified: false
      });

      logger.info(`User registered: ${user.id}`);
      return user;
    } catch (error) {
      logger.error('Registration error:', error);
      throw error;
    }
  }

  /**
   * Login with email and password (deprecated - use Google OAuth instead)
   */
  async login(email, password) {
    try {
      const user = await authDbService.findUserByEmail(email);
      
      if (!user) {
        throw new Error('Invalid credentials');
      }

      if (!user.password) {
        throw new Error('Please use Google login');
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        throw new Error('Invalid credentials');
      }

      if (!user.isVerified) {
        throw new Error('Please verify your email first');
      }

      if (!user.isActive) {
        throw new Error('Account is deactivated');
      }

      return user;
    } catch (error) {
      logger.error('Login error:', error);
      throw error;
    }
  }

  /**
   * Generate OTP
   */
  async generateOTP(userId, purpose) {
    try {
      // Invalidate previous OTPs (DB operation)
      await authDbService.invalidatePreviousOTPs(userId, purpose);

      // Generate 6-digit OTP (business logic)
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      
      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + config.OTP_EXPIRY_MINUTES);

      // Create OTP record in DB
      await authDbService.createOTP({
        userId,
        otpCode: otp,
        purpose,
        expiresAt,
        isVerified: false,
        attemptCount: 0
      });

      // Send OTP via SMS if user has mobile number
      const user = await authDbService.findUserById(userId);
      if (user && user.mobile) {
        try {
          await smsService.sendOTP(user.mobile, otp, config.OTP_EXPIRY_MINUTES);
          logger.info(`OTP sent via SMS to ${user.mobile} for user ${userId}`);
        } catch (smsError) {
          logger.error('Failed to send OTP via SMS:', smsError);
          // Don't throw error if SMS fails in development
          if (config.NODE_ENV !== 'development') {
            throw new Error('Failed to send OTP. Please try again.');
          }
        }
      }

      // Also send OTP via email if user has email
      if (user && user.email) {
        try {
          const userName = user.profile?.fullName || 'User';
          await emailService.sendOTP(user.email, otp, userName, config.OTP_EXPIRY_MINUTES);
          logger.info(`OTP sent via email to ${user.email} for user ${userId}`);
        } catch (emailError) {
          logger.error('Failed to send OTP via email:', emailError);
          // Don't throw error if email fails
        }
      }

      logger.info(`OTP generated for user ${userId}: ${otp}`);
      return otp;
    } catch (error) {
      logger.error('OTP generation error:', error);
      throw error;
    }
  }

  /**
   * Verify OTP - Step 3 of Auth Flow
   * For mobile verification, mark user as mobile_verified after OTP verification
   */
  async verifyOTP(userId, otp, purpose = 'MOBILE_VERIFICATION') {
    try {
      const otpRecord = await authDbService.findOTP(userId, otp, purpose);

      if (!otpRecord) {
        throw new Error('Invalid OTP');
      }

      if (new Date() > otpRecord.expiresAt) {
        throw new Error('OTP expired');
      }

      // Mark OTP as verified
      await authDbService.markOTPAsVerified(otpRecord.id);

      // Mark user as mobile verified if this is a mobile verification OTP
      if (purpose === 'MOBILE_VERIFICATION') {
        await authDbService.updateUser(userId, { isMobileVerified: true });
        logger.info(`Mobile verification completed for user ${userId}`);
      } else {
        // For other OTP purposes, mark general verification
        await authDbService.updateUser(userId, { isVerified: true });
      }

      logger.info(`OTP verified for user ${userId}, purpose: ${purpose}`);
      return true;
    } catch (error) {
      logger.error('OTP verification error:', error);
      throw error;
    }
  }

  /**
   * Create session and generate JWT
   */
  async createSession(userId, ipAddress, userAgent) {
    try {
      // Invalidate all existing sessions (single session policy)
      await authDbService.invalidateActiveSessions(userId);

      // Generate JWT
      const token = jwt.sign(
        { userId },
        config.JWT_SECRET,
        { expiresIn: config.JWT_EXPIRES_IN }
      );

      // Calculate expiry date
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

      // Create new session
      const session = await authDbService.createSession({
        userId,
        token,
        ipAddress,
        userAgent,
        expiresAt,
        isActive: true
      });

      // Update last login
      await authDbService.updateLastLogin(userId);

      logger.info(`Session created for user ${userId}`);
      return token;
    } catch (error) {
      logger.error('Session creation error:', error);
      throw error;
    }
  }

  /**
   * Validate session
   */
  async validateSession(token) {
    try {
      // Verify JWT
      jwt.verify(token, config.JWT_SECRET);

      // Check session in database
      const session = await authDbService.findSessionByToken(token);

      if (!session) {
        throw new Error('Invalid session');
      }

      if (new Date() > session.expiresAt) {
        await authDbService.invalidateSessionByToken(token);
        throw new Error('Session expired');
      }

      return session.user;
    } catch (error) {
      logger.error('Session validation error:', error);
      throw error;
    }
  }

  /**
   * Logout - invalidate session
   */
  async logout(token) {
    try {
      await authDbService.invalidateSessionByToken(token);

      logger.info('User logged out');
      return true;
    } catch (error) {
      logger.error('Logout error:', error);
      throw error;
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(userId) {
    try {
      const user = await authDbService.findUserById(userId);
      
      if (!user) {
        throw new Error('User not found');
      }

      return user;
    } catch (error) {
      logger.error('Get user error:', error);
      throw error;
    }
  }

  /**
   * Get user by UUID
   */
  async getUserByUuid(uuid) {
    try {
      const user = await authDbService.findUserByUuid(uuid);
      
      if (!user) {
        throw new Error('User not found');
      }

      return user;
    } catch (error) {
      logger.error('Get user by UUID error:', error);
      throw error;
    }
  }
}

module.exports = new AuthService();
