const express = require('express');
const router = express.Router();
const subscriptionController = require('./subscriptions.controller');
const { authenticate } = require('../../middleware/auth');
const { validateRequest } = require('../../middleware/validator');
const { createSubscriptionSchema } = require('./subscriptions.validator');

/**
 * @route   GET /api/v1/subscriptions/plans
 * @desc    Get all subscription plans
 * @access  Public
 */
router.get('/plans', subscriptionController.getPlans);

/**
 * @route   POST /api/v1/subscriptions/subscribe
 * @desc    Create subscription
 * @access  Private
 */
router.post('/subscribe', authenticate, validateRequest(createSubscriptionSchema), subscriptionController.createSubscription);

/**
 * @route   GET /api/v1/subscriptions/status
 * @desc    Get user's subscription status
 * @access  Private
 */
router.get('/status', authenticate, subscriptionController.getSubscriptionStatus);

/**
 * @route   POST /api/v1/subscriptions/:subscriptionId/cancel
 * @desc    Cancel subscription
 * @access  Private
 */
router.post('/:subscriptionId/cancel', authenticate, subscriptionController.cancelSubscription);

module.exports = router;
