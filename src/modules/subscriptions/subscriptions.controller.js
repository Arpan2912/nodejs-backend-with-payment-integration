const subscriptionService = require('./subscriptions.service');
const logger = require('../../utils/logger');
const { sendSuccess, sendError } = require('../../utils/response');

class SubscriptionController {
  /**
   * Get all subscription plans
   */
  async getPlans(req, res) {
    try {
      const plans = await subscriptionService.getPlans();

      return sendSuccess(res, {
        data: plans
      });
    } catch (error) {
      logger.error('Get plans controller error:', error);
      return sendError(res, {
        status: 500,
        code: 'FETCH_PLANS_FAILED',
        message: error.message
      });
    }
  }

  /**
   * Create subscription
   */
  async createSubscription(req, res) {
    try {
      const userId = req.user.id;
      const { planId } = req.body;

      const subscription = await subscriptionService.createSubscription(userId, planId);

      // Return subscription with UUID as the id for external API
      return sendSuccess(res, {
        status: 201,
        message: 'Subscription created successfully',
        data: {
          id: subscription.uuid,  // Use UUID for external API
          uuid: subscription.uuid,
          userId: subscription.userId,
          planId: subscription.planId,
          status: subscription.status,
          createdAt: subscription.createdAt
        }
      });
    } catch (error) {
      logger.error('Create subscription controller error:', error);
      return sendError(res, {
        status: 400,
        code: 'CREATE_SUBSCRIPTION_FAILED',
        message: error.message
      });
    }
  }

  /**
   * Get user's subscription status
   */
  async getSubscriptionStatus(req, res) {
    try {
      const userId = req.user.id;
      const subscription = await subscriptionService.getUserSubscription(userId);

      return sendSuccess(res, {
        data: subscription
      });
    } catch (error) {
      logger.error('Get subscription status controller error:', error);
      return sendError(res, {
        status: 500,
        code: 'FETCH_SUBSCRIPTION_FAILED',
        message: error.message
      });
    }
  }

  /**
   * Cancel subscription
   */
  async cancelSubscription(req, res) {
    try {
      const userId = req.user.id;
      const { subscriptionId } = req.params;

      const subscription = await subscriptionService.cancelSubscription(userId, subscriptionId);

      return sendSuccess(res, {
        message: 'Subscription cancelled successfully',
        data: subscription
      });
    } catch (error) {
      logger.error('Cancel subscription controller error:', error);
      return sendError(res, {
        status: 400,
        code: 'CANCEL_SUBSCRIPTION_FAILED',
        message: error.message
      });
    }
  }
}

module.exports = new SubscriptionController();
