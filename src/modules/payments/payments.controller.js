const paymentService = require('./payments.service');
const subscriptionService = require('../subscriptions/subscriptions.service');
const logger = require('../../utils/logger');
const { sendSuccess, sendError } = require('../../utils/response');

class PaymentController {
  /**
   * Create payment order
   */
  async createOrder(req, res) {
    try {
      const userId = req.user.id;
      const { subscriptionId } = req.body;

      // Find subscription by UUID
      const subscriptionsDbService = require('../subscriptions/subscriptions.db.service');
      const subscription = await subscriptionsDbService.findSubscriptionByUuid(subscriptionId);

      if (!subscription || subscription.userId !== userId) {
        return sendError(res, {
          status: 400,
          code: 'INVALID_SUBSCRIPTION',
          message: 'Invalid subscription'
        });
      }

      // Create payment order using the subscription's integer ID
      const { payment, razorpayOrder } = await paymentService.createOrder(
        userId,
        subscription.id,  // Use integer ID for internal operations
        parseFloat(subscription.plan.price),
        subscription.plan.currency
      );

      return sendSuccess(res, {
        status: 201,
        message: 'Payment order created successfully',
        data: {
          orderId: razorpayOrder.id,
          amount: razorpayOrder.amount,
          currency: razorpayOrder.currency,
          paymentId: payment.id
        }
      });
    } catch (error) {
      logger.error('Create order controller error:', error);
      return sendError(res, {
        status: 400,
        code: 'CREATE_ORDER_FAILED',
        message: error.message
      });
    }
  }

  /**
   * Verify payment
   */
  async verifyPayment(req, res) {
    try {
      const { orderId, paymentId, signature } = req.body;

      const payment = await paymentService.verifyPayment(orderId, paymentId, signature);

      return sendSuccess(res, {
        message: 'Payment verified successfully',
        data: payment
      });
    } catch (error) {
      logger.error('Verify payment controller error:', error);
      return sendError(res, {
        status: 400,
        code: 'PAYMENT_VERIFICATION_FAILED',
        message: error.message
      });
    }
  }

  /**
   * Handle payment webhook
   */
  async handleWebhook(req, res) {
    try {
      const signature = req.headers['x-razorpay-signature'];
      const payload = req.body;

      await paymentService.handleWebhook(payload, signature);

      return sendSuccess(res, {
        message: 'Webhook processed successfully'
      });
    } catch (error) {
      logger.error('Webhook controller error:', error);
      return sendError(res, {
        status: 400,
        code: 'WEBHOOK_PROCESSING_FAILED',
        message: error.message
      });
    }
  }

  /**
   * Refund payment
   */
  async refundPayment(req, res) {
    try {
      const userId = req.user.id;
      const { paymentId, amount, reason } = req.body;

      const refund = await paymentService.refundPayment(userId, paymentId, amount, reason);

      return sendSuccess(res, {
        message: 'Refund processed successfully',
        data: refund
      });
    } catch (error) {
      logger.error('Refund payment controller error:', error);
      return sendError(res, {
        status: 400,
        code: 'REFUND_FAILED',
        message: error.message
      });
    }
  }
}

module.exports = new PaymentController();
