const Joi = require('joi');

const createOrderSchema = Joi.object({
  subscriptionId: Joi.string().uuid().required()
});

const verifyPaymentSchema = Joi.object({
  orderId: Joi.string().required(),
  paymentId: Joi.string().required(),
  signature: Joi.string().required()
});

const refundPaymentSchema = Joi.object({
  paymentId: Joi.alternatives().try(
    Joi.number().integer().positive(),
    Joi.string().uuid()
  ).required(),
  amount: Joi.number().positive().optional(),
  reason: Joi.string().max(255).optional()
});

module.exports = {
  createOrderSchema,
  verifyPaymentSchema,
  refundPaymentSchema
};
