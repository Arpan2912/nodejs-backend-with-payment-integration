const Joi = require('joi');

const updateProfileSchema = Joi.object({
  name: Joi.string().min(2).optional(),
  mobile: Joi.string().pattern(/^[0-9]{10}$/).optional()
});

module.exports = {
  updateProfileSchema
};
