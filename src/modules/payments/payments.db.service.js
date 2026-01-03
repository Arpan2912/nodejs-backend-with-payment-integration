const { Payment } = require('../../models');
const logger = require('../../utils/logger');

class PaymentsDbService {
  /**
   * Create payment record
   */
  async createPayment(paymentData) {
    try {
      const payment = await Payment.create(paymentData);
      return payment;
    } catch (error) {
      logger.error('Create payment error:', error);
      throw error;
    }
  }

  /**
   * Find payment by order ID
   */
  async findPaymentByOrderId(orderId) {
    try {
      const payment = await Payment.findOne({
        where: { gatewayOrderId: orderId }
      });
      return payment;
    } catch (error) {
      logger.error('Find payment by order ID error:', error);
      throw error;
    }
  }

  /**
   * Find payment by ID
   */
  async findPaymentById(paymentId) {
    try {
      const payment = await Payment.findByPk(paymentId);
      return payment;
    } catch (error) {
      logger.error('Find payment by ID error:', error);
      throw error;
    }
  }

  /**
   * Update payment
   */
  async updatePayment(paymentId, updateData) {
    try {
      await Payment.update(updateData, {
        where: { id: paymentId }
      });
      return this.findPaymentById(paymentId);
    } catch (error) {
      logger.error('Update payment error:', error);
      throw error;
    }
  }

  /**
   * Find payment by subscription ID
   */
  async findPaymentBySubscriptionId(subscriptionId) {
    try {
      const payment = await Payment.findOne({
        where: { subscriptionId },
        order: [['createdAt', 'DESC']]
      });
      return payment;
    } catch (error) {
      logger.error('Find payment by subscription ID error:', error);
      throw error;
    }
  }

  /**
   * Get user payments
   */
  async getUserPayments(userId) {
    try {
      const payments = await Payment.findAll({
        where: { userId },
        order: [['createdAt', 'DESC']]
      });
      return payments;
    } catch (error) {
      logger.error('Get user payments error:', error);
      throw error;
    }
  }
}

module.exports = new PaymentsDbService();
