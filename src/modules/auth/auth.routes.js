const express = require('express');
const router = express.Router();
const authController = require('./auth.controller');
const { validateRequest } = require('../../middleware/validator');
const { verifyGoogleToken } = require('../../middleware/googleAuth');
const { registerSchema, loginSchema, verifyOTPSchema, sendOTPSchema, captureMobileSchema } = require('./auth.validator');

/**
 * @route   POST /api/v1/auth/google
 * @desc    Google OAuth callback - Step 1
 * @access  Public
 * @body    { idToken: string } - Google ID token from frontend
 */
router.post('/google', verifyGoogleToken, authController.googleCallback);

/**
 * @route   POST /api/v1/auth/capture-mobile
 * @desc    Capture mobile number and send OTP - Step 2
 * @access  Public
 */
router.post('/capture-mobile', validateRequest(captureMobileSchema), authController.captureMobileNumber);

/**
 * @route   POST /api/v1/auth/verify-mobile-otp
 * @desc    Verify mobile OTP and create session - Step 3
 * @access  Public
 */
router.post('/verify-mobile-otp', validateRequest(verifyOTPSchema), authController.verifyMobileOTP);

/**
 * @route   POST /api/v1/auth/register
 * @desc    Register new user (deprecated - use Google OAuth)
 * @access  Public
 */
router.post('/register', validateRequest(registerSchema), authController.register);

/**
 * @route   POST /api/v1/auth/login
 * @desc    Login user (deprecated - use Google OAuth)
 * @access  Public
 */
router.post('/login', validateRequest(loginSchema), authController.login);

/**
 * @route   POST /api/v1/auth/verify-otp
 * @desc    Verify OTP (deprecated - use verify-mobile-otp)
 * @access  Public
 */
router.post('/verify-otp', validateRequest(verifyOTPSchema), authController.verifyOTP);

/**
 * @route   POST /api/v1/auth/send-otp
 * @desc    Send OTP
 * @access  Public
 */
router.post('/send-otp', validateRequest(sendOTPSchema), authController.sendOTP);

/**
 * @route   POST /api/v1/auth/logout
 * @desc    Logout user
 * @access  Private
 */
router.post('/logout', authController.logout);

module.exports = router;
