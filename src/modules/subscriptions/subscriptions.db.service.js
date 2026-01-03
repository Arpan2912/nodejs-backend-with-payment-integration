const { Subscription, SubscriptionPlan } = require('../../models');
const logger = require('../../utils/logger');

class SubscriptionsDbService {
  /**
   * Find all active subscription plans
   */
  async findAllActivePlans() {
    try {
      const plans = await SubscriptionPlan.findAll({
        attributes: { exclude: ['id', 'isDeleted', 'createdBy', 'updatedBy', 'createdAt', 'updatedAt'] },
        where: { isActive: true },
        order: [['price', 'ASC']]
      });
      return plans;
    } catch (error) {
      logger.error('Find all active plans error:', error);
      throw error;
    }
  }

  /**
   * Find subscription plan by ID
   */
  async findPlanById(planId) {
    try {
      const plan = await SubscriptionPlan.findByPk(planId);
      return plan;
    } catch (error) {
      logger.error('Find plan by ID error:', error);
      throw error;
    }
  }

  /**
   * Find subscription plan by UUID
   */
  async findPlanByUuid(uuid) {
    try {
      const plan = await SubscriptionPlan.findOne({
        where: { uuid }
      });
      return plan;
    } catch (error) {
      logger.error('Find plan by UUID error:', error);
      throw error;
    }
  }

  /**
   * Find active subscription for user
   */
  async findActiveSubscription(userId) {
    try {
      const subscription = await Subscription.findOne({
        where: {
          userId,
          status: 'ACTIVE'
        }
      });
      return subscription;
    } catch (error) {
      logger.error('Find active subscription error:', error);
      throw error;
    }
  }

  /**
   * Create subscription
   */
  async createSubscription(subscriptionData) {
    try {
      const subscription = await Subscription.create(subscriptionData);
      return subscription;
    } catch (error) {
      logger.error('Create subscription error:', error);
      throw error;
    }
  }

  /**
   * Find subscription by ID
   */
  async findSubscriptionById(subscriptionId) {
    try {
      const subscription = await Subscription.findByPk(subscriptionId, {
        include: [{
          model: SubscriptionPlan,
          as: 'plan'
        }]
      });
      return subscription;
    } catch (error) {
      logger.error('Find subscription by ID error:', error);
      throw error;
    }
  }

  /**
   * Find subscription by UUID
   */
  async findSubscriptionByUuid(uuid) {
    try {
      const subscription = await Subscription.findOne({
        where: { uuid },
        include: [{
          model: SubscriptionPlan,
          as: 'plan'
        }]
      });
      return subscription;
    } catch (error) {
      logger.error('Find subscription by UUID error:', error);
      throw error;
    }
  }

  /**
   * Update subscription
   */
  async updateSubscription(subscriptionId, updateData) {
    try {
      await Subscription.update(updateData, {
        where: { id: subscriptionId }
      });
      return this.findSubscriptionById(subscriptionId);
    } catch (error) {
      logger.error('Update subscription error:', error);
      throw error;
    }
  }

  /**
   * Get user subscriptions
   */
  async getUserSubscriptions(userId) {
    try {
      const subscriptions = await Subscription.findAll({
        where: { userId },
        include: [{
          model: SubscriptionPlan,
          as: 'plan'
        }],
        order: [['createdAt', 'DESC']]
      });
      return subscriptions;
    } catch (error) {
      logger.error('Get user subscriptions error:', error);
      throw error;
    }
  }
}

module.exports = new SubscriptionsDbService();
