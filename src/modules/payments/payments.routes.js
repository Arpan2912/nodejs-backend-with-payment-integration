const express = require('express');
const router = express.Router();
const paymentController = require('./payments.controller');
const { authenticate } = require('../../middleware/auth');
const { validateRequest } = require('../../middleware/validator');
const { createOrderSchema, verifyPaymentSchema, refundPaymentSchema } = require('./payments.validator');

/**
 * @route   POST /api/v1/payments/create-order
 * @desc    Create payment order
 * @access  Private
 */
router.post('/create-order', authenticate, validateRequest(createOrderSchema), paymentController.createOrder);

/**
 * @route   POST /api/v1/payments/verify
 * @desc    Verify payment
 * @access  Private
 */
router.post('/verify', authenticate, validateRequest(verifyPaymentSchema), paymentController.verifyPayment);

/**
 * @route   POST /api/v1/payments/webhook
 * @desc    Handle payment webhook
 * @access  Public
 */
router.post('/webhook', paymentController.handleWebhook);

/**
 * @route   POST /api/v1/payments/refund
 * @desc    Refund payment
 * @access  Private
 */
router.post('/refund', authenticate, validateRequest(refundPaymentSchema), paymentController.refundPayment);

module.exports = router;
