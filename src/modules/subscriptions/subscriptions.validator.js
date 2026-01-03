const Joi = require('joi');

const createSubscriptionSchema = Joi.object({
  planId: Joi.string().uuid().required()
});

module.exports = {
  createSubscriptionSchema
};
