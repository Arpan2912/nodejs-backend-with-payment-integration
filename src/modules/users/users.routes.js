const express = require('express');
const router = express.Router();
const userController = require('./users.controller');
const { authenticate } = require('../../middleware/auth');
const { validateRequest } = require('../../middleware/validator');
const { updateProfileSchema } = require('./users.validator');

/**
 * @route   GET /api/v1/users/me
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/me', authenticate, userController.getProfile);

/**
 * @route   PUT /api/v1/users/me
 * @desc    Update current user profile
 * @access  Private
 */
router.put('/me', authenticate, validateRequest(updateProfileSchema), userController.updateProfile);

module.exports = router;
