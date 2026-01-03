const Joi = require('joi');

const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  name: Joi.string().min(2).required(),
  mobile: Joi.string().pattern(/^\+?[1-9]\d{0,2}[0-9]{10,14}$/).optional()
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

const captureMobileSchema = Joi.object({
  userId: Joi.string().uuid().required(),
  mobileNumber: Joi.string().pattern(/^\+?[1-9]\d{0,2}[0-9]{10,14}$/).required()
});

const verifyOTPSchema = Joi.object({
  userId: Joi.string().uuid().required(),
  otp: Joi.string().length(6).required(),
  purpose: Joi.string().valid('REGISTRATION', 'LOGIN', 'PASSWORD_RESET', 'MOBILE_VERIFICATION').optional()
});

const sendOTPSchema = Joi.object({
  userId: Joi.string().uuid().required(),
  purpose: Joi.string().valid('REGISTRATION', 'LOGIN', 'PASSWORD_RESET', 'MOBILE_VERIFICATION').required()
});

module.exports = {
  registerSchema,
  loginSchema,
  captureMobileSchema,
  verifyOTPSchema,
  sendOTPSchema
};
