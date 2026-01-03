const Razorpay = require('razorpay');
const crypto = require('crypto');
const subscriptionService = require('../subscriptions/subscriptions.service');
const config = require('../../config/env');
const logger = require('../../utils/logger');
const paymentsDbService = require('./payments.db.service');
const webhookDbService = require('../webhooks/webhook.db.service');

class PaymentService {
  constructor() {
    this.razorpay = new Razorpay({
      key_id: config.RAZORPAY_KEY_ID,
      key_secret: config.RAZORPAY_KEY_SECRET
    });
  }

  /**
   * Create payment order
   */
  async createOrder(userId, subscriptionId, amount, currency = 'INR') {
    try {
      // Create Razorpay order
      const options = {
        amount: Math.round(amount * 100), // Amount in paise
        currency,
        receipt: `order_${Date.now()}`,
        notes: {
          userId,
          subscriptionId
        }
      };

      const razorpayOrder = await this.razorpay.orders.create(options);

      // Save payment record
      const payment = await paymentsDbService.createPayment({
        userId,
        subscriptionId,
        gatewayOrderId: razorpayOrder.id,
        amount,
        currency,
        gateway: 'RAZORPAY',
        status: 'CREATED',
        paymentGateway: 'razorpay',
        metadata: {
          razorpayOrderId: razorpayOrder.id
        }
      });

      logger.info(`Payment order created: ${payment.id}`);
      return {
        payment,
        razorpayOrder
      };
    } catch (error) {
      logger.error('Create order error:', error);
      throw error;
    }
  }

  /**
   * Verify payment signature
   */
  verifySignature(orderId, paymentId, signature) {
    try {
      const body = orderId + '|' + paymentId;
      const expectedSignature = crypto
        .createHmac('sha256', config.RAZORPAY_KEY_SECRET)
        .update(body.toString())
        .digest('hex');

      return expectedSignature === signature;
    } catch (error) {
      logger.error('Verify signature error:', error);
      return false;
    }
  }

  /**
   * Verify and update payment (frontend fallback)
   */
  async verifyPayment(orderId, paymentId, signature) {
    try {
      const isValid = this.verifySignature(orderId, paymentId, signature);

      if (!isValid) {
        throw new Error('Invalid payment signature');
      }

      // Update payment record
      const payment = await paymentsDbService.findPaymentByOrderId(orderId);

      if (!payment) {
        throw new Error('Payment not found');
      }

      // Check if already processed by webhook
      if (payment.status === 'SUCCESS') {
        logger.info(`Payment already verified by webhook: ${payment.id}`);
        return payment;
      }

      // Update payment (webhook might not have arrived yet)
      const updatedPayment = await paymentsDbService.updatePayment(payment.id, {
        gatewayPaymentId: paymentId,
        status: 'SUCCESS',
        metadata: {
          ...payment.metadata,
          razorpayPaymentId: paymentId,
          razorpaySignature: signature,
          verifiedAt: new Date().toISOString(),
          verificationMethod: 'FRONTEND'
        }
      });

      // Activate subscription (idempotent - won't duplicate if webhook already did it)
      if (updatedPayment.subscriptionId) {
        await subscriptionService.activateSubscription(updatedPayment.subscriptionId);
      }

      logger.info(`Payment verified via frontend: ${updatedPayment.id}`);
      return updatedPayment;
    } catch (error) {
      logger.error('Verify payment error:', error);
      throw error;
    }
  }

  /**
   * Verify webhook signature
   */
  verifyWebhookSignature(payload, signature) {
    try {
      const expectedSignature = crypto
        .createHmac('sha256', config.RAZORPAY_WEBHOOK_SECRET)
        .update(JSON.stringify(payload))
        .digest('hex');
      return expectedSignature === signature;
    } catch (error) {
      logger.error('Webhook signature verification error:', error);
      return false;
    }
  }

  /**
   * Handle payment webhook with idempotency
   */
  async handleWebhook(payload, signature) {
    try {
      // 1. Verify signature
      if (!this.verifyWebhookSignature(payload, signature)) {
        logger.error('Invalid webhook signature');
        throw new Error('Invalid webhook signature');
      }

      const event = payload.event;
      const paymentEntity = payload.payload.payment.entity;
      const eventId = `${paymentEntity.id}_${event}_${Date.now()}`;

      logger.info(`Webhook received: ${event}, Event ID: ${eventId}`);

      // 2. Check for duplicate (idempotency)
      const existingEvent = await webhookDbService.findByEventId(eventId);
      if (existingEvent && existingEvent.status === 'PROCESSED') {
        logger.info(`Duplicate webhook ignored: ${eventId}`);
        return { status: 'DUPLICATE', eventId };
      }

      // 3. Log webhook event
      const webhookEvent = await webhookDbService.createWebhookEvent({
        eventId,
        eventType: event,
        payload,
        status: 'PENDING'
      });

      try {
        // 4. Process event
        await this.processWebhookEvent(event, paymentEntity);

        // 5. Mark as processed
        await webhookDbService.updateWebhookEvent(webhookEvent.id, {
          status: 'PROCESSED',
          processedAt: new Date()
        });

        logger.info(`Webhook processed successfully: ${eventId}`);
        return { status: 'SUCCESS', eventId };
      } catch (processingError) {
        // 6. Mark as failed
        await webhookDbService.updateWebhookEvent(webhookEvent.id, {
          status: 'FAILED',
          errorMessage: processingError.message,
          retryCount: webhookEvent.retryCount + 1
        });
        logger.error(`Webhook processing failed: ${eventId}`, processingError);
        throw processingError;
      }
    } catch (error) {
      logger.error('Webhook handling error:', error);
      throw error;
    }
  }

  /**
   * Process webhook event based on type
   */
  async processWebhookEvent(event, paymentEntity) {
    switch (event) {
      case 'payment.authorized':
        await this.handlePaymentAuthorized(paymentEntity);
        break;
      case 'payment.captured':
        await this.handlePaymentCaptured(paymentEntity);
        break;
      case 'payment.failed':
        await this.handlePaymentFailed(paymentEntity);
        break;
      case 'payment.pending':
        await this.handlePaymentPending(paymentEntity);
        break;
      default:
        logger.warn(`Unhandled webhook event: ${event}`);
    }
  }

  /**
   * Handle payment authorized event
   */
  async handlePaymentAuthorized(paymentEntity) {
    try {
      const payment = await paymentsDbService.findPaymentByOrderId(paymentEntity.order_id);

      if (!payment) {
        logger.error(`Payment not found for order: ${paymentEntity.order_id}`);
        return;
      }

      await paymentsDbService.updatePayment(payment.id, {
        gatewayPaymentId: paymentEntity.id,
        status: 'AUTHORIZED',
        metadata: {
          ...payment.metadata,
          authorizedAt: new Date().toISOString()
        }
      });

      logger.info(`Payment authorized: ${payment.id}`);
    } catch (error) {
      logger.error('Handle payment authorized error:', error);
      throw error;
    }
  }

  /**
   * Handle payment pending event
   */
  async handlePaymentPending(paymentEntity) {
    try {
      const payment = await paymentsDbService.findPaymentByOrderId(paymentEntity.order_id);

      if (!payment) {
        logger.error(`Payment not found for order: ${paymentEntity.order_id}`);
        return;
      }

      await paymentsDbService.updatePayment(payment.id, {
        status: 'PENDING',
        metadata: {
          ...payment.metadata,
          pendingAt: new Date().toISOString()
        }
      });

      logger.info(`Payment pending: ${payment.id}`);
    } catch (error) {
      logger.error('Handle payment pending error:', error);
      throw error;
    }
  }

  /**
   * Handle payment captured event
   */
  async handlePaymentCaptured(paymentEntity) {
    try {
      const payment = await paymentsDbService.findPaymentByOrderId(paymentEntity.order_id);

      if (!payment) {
        logger.error(`Payment not found for order: ${paymentEntity.order_id}`);
        throw new Error('Payment not found');
      }

      // Prevent duplicate processing
      if (payment.status === 'SUCCESS') {
        logger.info(`Payment already processed: ${payment.id}`);
        return payment;
      }

      // Update payment status
      const updatedPayment = await paymentsDbService.updatePayment(payment.id, {
        gatewayPaymentId: paymentEntity.id,
        status: 'SUCCESS',
        metadata: {
          ...payment.metadata,
          capturedAt: new Date().toISOString(),
          method: paymentEntity.method,
          email: paymentEntity.email,
          contact: paymentEntity.contact,
          capturedVia: 'WEBHOOK'
        }
      });

      // Activate subscription (with duplicate check)
      if (updatedPayment.subscriptionId) {
        await subscriptionService.activateSubscription(updatedPayment.subscriptionId);
        logger.info(`Subscription activated via webhook: ${updatedPayment.subscriptionId}`);
      }

      logger.info(`Payment captured via webhook: ${updatedPayment.id}`);
      return updatedPayment;
    } catch (error) {
      logger.error('Handle payment captured error:', error);
      throw error;
    }
  }

  /**
   * Handle payment failed event
   */
  async handlePaymentFailed(paymentEntity) {
    try {
      const payment = await paymentsDbService.findPaymentByOrderId(paymentEntity.order_id);

      if (payment) {
        await paymentsDbService.updatePayment(payment.id, {
          status: 'FAILED',
          metadata: {
            ...payment.metadata,
            errorCode: paymentEntity.error_code,
            errorDescription: paymentEntity.error_description
          }
        });

        logger.info(`Payment failed: ${payment.id}`);
      }
    } catch (error) {
      logger.error('Handle payment failed error:', error);
      throw error;
    }
  }

  /**
   * Get payment by order ID
   */
  async getPaymentByOrderId(orderId) {
    try {
      const payment = await paymentsDbService.findPaymentByOrderId(orderId);
      return payment;
    } catch (error) {
      logger.error('Get payment by order ID error:', error);
      throw error;
    }
  }

  /**
   * Refund payment
   */
  async refundPayment(userId, paymentId, amount = null, reason = '') {
    try {
      // Get payment record
      const payment = await paymentsDbService.findPaymentById(paymentId);

      if (!payment) {
        throw new Error('Payment not found');
      }

      // Verify payment belongs to user
      if (payment.userId !== userId) {
        throw new Error('Unauthorized to refund this payment');
      }

      // Check if payment is successful
      if (payment.status !== 'SUCCESS') {
        throw new Error('Only successful payments can be refunded');
      }

      // Check if already refunded
      if (payment.status === 'REFUNDED') {
        throw new Error('Payment already refunded');
      }

      // Determine refund amount (full refund if not specified)
      const refundAmount = amount || payment.amount;

      // Validate refund amount
      if (refundAmount > payment.amount) {
        throw new Error('Refund amount cannot exceed payment amount');
      }

      // Create Razorpay refund
      const razorpayRefund = await this.razorpay.payments.refund(payment.gatewayPaymentId, {
        amount: Math.round(refundAmount * 100), // Amount in paise
        notes: {
          reason: reason || 'Customer requested refund',
          userId: userId
        }
      });

      // Update payment record
      const updatedPayment = await paymentsDbService.updatePayment(payment.id, {
        status: refundAmount === payment.amount ? 'REFUNDED' : 'PARTIAL_REFUND',
        metadata: {
          ...payment.metadata,
          refundId: razorpayRefund.id,
          refundAmount: refundAmount,
          refundReason: reason,
          refundedAt: new Date().toISOString()
        }
      });

      logger.info(`Payment refunded: ${payment.id}, Amount: ${refundAmount}`);

      return {
        payment: updatedPayment,
        refund: {
          id: razorpayRefund.id,
          amount: refundAmount,
          currency: payment.currency,
          status: razorpayRefund.status,
          createdAt: razorpayRefund.created_at
        }
      };
    } catch (error) {
      logger.error('Refund payment error:', error);
      throw error;
    }
  }
}

module.exports = new PaymentService();
