const userService = require('../users/users.service');
const logger = require('../../utils/logger');
const subscriptionsDbService = require('./subscriptions.db.service');
const { Op } = require('sequelize');

class SubscriptionService {
  /**
   * Get all subscription plans
   */
  async getPlans() {
    try {
      const plans = await subscriptionsDbService.findAllActivePlans();
      return plans;
    } catch (error) {
      logger.error('Get plans error:', error);
      throw error;
    }
  }

  /**
   * Get plan by ID
   */
  async getPlanById(planId) {
    try {
      const plan = await subscriptionsDbService.findPlanById(planId);

      if (!plan) {
        throw new Error('Subscription plan not found');
      }

      return plan;
    } catch (error) {
      logger.error('Get plan by ID error:', error);
      throw error;
    }
  }

  /**
   * Get plan by UUID
   */
  async getPlanByUuid(uuid) {
    try {
      const plan = await subscriptionsDbService.findPlanByUuid(uuid);

      if (!plan) {
        throw new Error('Subscription plan not found');
      }

      return plan;
    } catch (error) {
      logger.error('Get plan by UUID error:', error);
      throw error;
    }
  }

  /**
   * Create subscription
   */
  async createSubscription(userId, planId) {
    try {
      // Check if user already has an active subscription
      const existingSubscription = await subscriptionsDbService.findActiveSubscription(userId);

      if (existingSubscription) {
        throw new Error('User already has an active subscription');
      }

      // Get plan details - check if planId is UUID or integer
      const isUuid = typeof planId === 'string' && planId.includes('-');
      const plan = isUuid
        ? await this.getPlanByUuid(planId)
        : await this.getPlanById(planId);

      // Create subscription using the plan's integer ID
      const subscription = await subscriptionsDbService.createSubscription({
        userId,
        planId: plan.id, // Use the integer ID for database foreign key
        status: 'PENDING'
      });

      logger.info(`Subscription created: ${subscription.id}`);
      return subscription;
    } catch (error) {
      logger.error('Create subscription error:', error);
      throw error;
    }
  }

  /**
   * Activate subscription (after successful payment)
   */
  async activateSubscription(subscriptionId) {
    try {
      const subscription = await subscriptionsDbService.findSubscriptionById(subscriptionId);

      if (!subscription) {
        throw new Error('Subscription not found');
      }

      // Prevent duplicate activation
      if (subscription.status === 'ACTIVE') {
        logger.warn(`Subscription already active: ${subscriptionId}`);
        return subscription;
      }

      // Only activate PENDING subscriptions
      if (subscription.status !== 'PENDING') {
        throw new Error(`Cannot activate subscription with status: ${subscription.status}`);
      }

      const startDate = new Date();
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + subscription.plan.durationDays);

      const updatedSubscription = await subscriptionsDbService.updateSubscription(subscriptionId, {
        status: 'ACTIVE',
        startDate,
        endDate
      });

      // Update user role to SUBSCRIBED (idempotent operation)
      await userService.updateUserRole(updatedSubscription.userId, 'SUBSCRIBED');

      logger.info(`Subscription activated: ${subscriptionId}`);
      return updatedSubscription;
    } catch (error) {
      logger.error('Activate subscription error:', error);
      throw error;
    }
  }

  /**
   * Get user's subscription status
   */
  async getUserSubscription(userId) {
    try {
      const subscriptions = await subscriptionsDbService.getUserSubscriptions(userId);

      // Return active or pending subscription
      return subscriptions.find(sub => ['ACTIVE', 'PENDING'].includes(sub.status)) || null;
    } catch (error) {
      logger.error('Get user subscription error:', error);
      throw error;
    }
  }

  /**
   * Cancel subscription
   */
  async cancelSubscription(userId, subscriptionId) {
    try {
      const subscription = await subscriptionsDbService.findSubscriptionById(subscriptionId);

      if (!subscription || subscription.userId !== userId) {
        throw new Error('Subscription not found');
      }

      const updatedSubscription = await subscriptionsDbService.updateSubscription(subscriptionId, {
        status: 'CANCELLED'
      });

      // Update user role to FREE
      await userService.updateUserRole(userId, 'FREE');

      logger.info(`Subscription cancelled: ${subscriptionId}`);
      return updatedSubscription;
    } catch (error) {
      logger.error('Cancel subscription error:', error);
      throw error;
    }
  }

  /**
   * Check and expire subscriptions
   */
  async expireSubscriptions() {
    try {
      const subscriptions = await subscriptionsDbService.getUserSubscriptions(null);
      const now = new Date();
      let expiredCount = 0;

      for (const subscription of subscriptions) {
        if (subscription.status === 'ACTIVE' && subscription.endDate && new Date(subscription.endDate) <= now) {
          await subscriptionsDbService.updateSubscription(subscription.id, {
            status: 'EXPIRED'
          });

          // Update user role to FREE
          await userService.updateUserRole(subscription.userId, 'FREE');

          logger.info(`Subscription expired: ${subscription.id}`);
          expiredCount++;
        }
      }

      return expiredCount;
    } catch (error) {
      logger.error('Expire subscriptions error:', error);
      throw error;
    }
  }
}

module.exports = new SubscriptionService();
