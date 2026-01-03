const authService = require('./auth.service');
const logger = require('../../utils/logger');
const { sendSuccess, sendError } = require('../../utils/response');

class AuthController {
  /**
   * Step 1: Google OAuth callback
   * Authenticates user via Google and returns access token
   * Next step: User must provide mobile number if not verified
   */
  async googleCallback(req, res) {
    try {
      if (!req.user) {
        return sendError(res, {
          status: 401,
          code: 'GOOGLE_AUTH_FAILED',
          message: 'Google authentication failed'
        });
      }

      const googleProfile = req.user;
      const user = await authService.googleLogin(googleProfile);

      const ipAddress =
        req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
        req.socket?.remoteAddress;

      const userAgent = req.headers['user-agent'] || 'unknown';

      const token = await authService.createSession(
        user.id,
        ipAddress,
        userAgent,
        { isPartial: !user.isMobileVerified }
      );

      logger.info('Google login successful', {
        userId: user.id,
        ipAddress,
        userAgent,
        isMobileVerified: user.isMobileVerified
      });

      return sendSuccess(res, {
        message: user.isMobileVerified
          ? 'Login successful'
          : 'Google authentication successful. Please verify your mobile number.',
        data: {
          token,
          user: {
            id: user.uuid,
            email: user.email,
            name: user.profile?.fullName || null,
            isMobileVerified: user.isMobileVerified,
            isEmailVerified: user.isEmailVerified
          }
        }
      });

    } catch (error) {
      logger.error('Google callback controller error', error);

      return sendError(res, {
        status: 400,
        code: 'GOOGLE_LOGIN_FAILED',
        message: 'Unable to login with Google'
      });
    }
  }

  /**
   * Step 2: Capture mobile number and send OTP
   * Called after Google login
   * Sends OTP to provided mobile number
   */
  async captureMobileNumber(req, res) {
    try {
      const { userId: userUuid, mobileNumber } = req.body;

      // Look up user by UUID to get integer ID
      const user = await authService.getUserByUuid(userUuid);
      if (!user) {
        return sendError(res, {
          status: 404,
          code: 'USER_NOT_FOUND',
          message: 'User not found'
        });
      }

      const otp = await authService.captureMobileNumber(user.id, mobileNumber);

      return sendSuccess(res, {
        message: 'OTP sent to mobile number. Please verify to continue.',
        data: {
          userId: userUuid,
          // In development, send OTP for testing
          otp: process.env.NODE_ENV === 'development' ? otp : undefined
        }
      });
    } catch (error) {
      logger.error('Capture mobile number controller error:', error);
      return sendError(res, {
        status: 400,
        code: 'MOBILE_CAPTURE_FAILED',
        message: error.message
      });
    }
  }

  /**
   * Verify mobile OTP
   * Verifies the mobile number for the user
   * Note: This is not part of the authentication process
   */
  async verifyMobileOTP(req, res) {
    try {
      const { userId: userUuid, otp } = req.body;

      // Look up user by UUID to get integer ID
      const user = await authService.getUserByUuid(userUuid);
      if (!user) {
        return sendError(res, {
          status: 404,
          code: 'USER_NOT_FOUND',
          message: 'User not found'
        });
      }

      // Verify OTP
      await authService.verifyOTP(user.id, otp, 'MOBILE_VERIFICATION');

      const updatedUser = await authService.getUserById(user.id);

      return sendSuccess(res, {
        message: 'Mobile verification successful.',
        data: {
          user: {
            id: updatedUser.id,
            email: updatedUser.email,
            name: updatedUser.profile?.fullName || null,
            mobile: updatedUser.mobile,
            isMobileVerified: updatedUser.isMobileVerified,
            isEmailVerified: updatedUser.isEmailVerified,
            status: updatedUser.status
          }
        }
      });
    } catch (error) {
      logger.error('Verify mobile OTP controller error:', error);
      return sendError(res, {
        status: 400,
        code: 'OTP_VERIFICATION_FAILED',
        message: error.message
      });
    }
  }

  /**
   * Register new user (deprecated - use Google OAuth instead)
   */
  async register(req, res) {
    try {
      const { email, password, name, mobile } = req.body;

      const user = await authService.register({ email, password, name, mobile });

      // Generate OTP
      const otp = await authService.generateOTP(user.id, 'REGISTRATION');

      return sendSuccess(res, {
        status: 201,
        message: 'User registered successfully. Please verify OTP.',
        data: {
          userId: user.id,
          email: user.email,
          // In production, don't send OTP in response
          otp: process.env.NODE_ENV === 'development' ? otp : undefined
        }
      });
    } catch (error) {
      logger.error('Register controller error:', error);
      return sendError(res, {
        status: 400,
        code: 'REGISTRATION_FAILED',
        message: error.message
      });
    }
  }

  /**
   * Login user (deprecated - use Google OAuth instead)
   */
  async login(req, res) {
    try {
      const { email, password } = req.body;

      const user = await authService.login(email, password);

      // Generate OTP for login
      const otp = await authService.generateOTP(user.id, 'LOGIN');

      return sendSuccess(res, {
        message: 'OTP sent successfully',
        data: {
          userId: user.id,
          email: user.email,
          otp: process.env.NODE_ENV === 'development' ? otp : undefined
        }
      });
    } catch (error) {
      logger.error('Login controller error:', error);
      return sendError(res, {
        status: 401,
        code: 'LOGIN_FAILED',
        message: error.message
      });
    }
  }

  /**
   * Verify OTP (deprecated - use verifyMobileOTP instead)
   */
  async verifyOTP(req, res) {
    try {
      const { userId: userUuid, otp, purpose } = req.body;

      // Look up user by UUID to get integer ID
      const user = await authService.getUserByUuid(userUuid);
      if (!user) {
        return sendError(res, {
          status: 404,
          code: 'USER_NOT_FOUND',
          message: 'User not found'
        });
      }

      await authService.verifyOTP(user.id, otp, purpose);

      // Create session after OTP verification
      const ipAddress = req.ip || req.connection.remoteAddress;
      const userAgent = req.headers['user-agent'];

      const token = await authService.createSession(user.id, ipAddress, userAgent);

      return sendSuccess(res, {
        message: 'OTP verified successfully',
        data: {
          token
        }
      });
    } catch (error) {
      logger.error('Verify OTP controller error:', error);
      return sendError(res, {
        status: 400,
        code: 'OTP_VERIFICATION_FAILED',
        message: error.message
      });
    }
  }

  /**
   * Send OTP
   */
  async sendOTP(req, res) {
    try {
      const { userId: userUuid, purpose } = req.body;

      // Look up user by UUID to get integer ID
      const user = await authService.getUserByUuid(userUuid);
      if (!user) {
        return sendError(res, {
          status: 404,
          code: 'USER_NOT_FOUND',
          message: 'User not found'
        });
      }

      const otp = await authService.generateOTP(user.id, purpose);

      return sendSuccess(res, {
        message: 'OTP sent successfully',
        data: {
          otp: process.env.NODE_ENV === 'development' ? otp : undefined
        }
      });
    } catch (error) {
      logger.error('Send OTP controller error:', error);
      return sendError(res, {
        status: 400,
        code: 'OTP_SEND_FAILED',
        message: error.message
      });
    }
  }

  /**
   * Logout
   */
  async logout(req, res) {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');

      await authService.logout(token);

      return sendSuccess(res, {
        message: 'Logged out successfully'
      });
    } catch (error) {
      logger.error('Logout controller error:', error);
      return sendError(res, {
        status: 400,
        code: 'LOGOUT_FAILED',
        message: error.message
      });
    }
  }
}

module.exports = new AuthController();
