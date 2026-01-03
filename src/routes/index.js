const express = require('express');
const authRoutes = require('../modules/auth/auth.routes');
const userRoutes = require('../modules/users/users.routes');
const subscriptionRoutes = require('../modules/subscriptions/subscriptions.routes');
const paymentRoutes = require('../modules/payments/payments.routes');
const { prepareSuccess } = require('../utils/response');

const router = express.Router();

// Health check
router.get('/health', (req, res) => {
  res.json(
    prepareSuccess({
      message: 'Server is running',
      extra: {
        timestamp: new Date().toISOString()
      }
    })
  );
});

// API routes
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/subscriptions', subscriptionRoutes);
router.use('/payments', paymentRoutes);

module.exports = router;
