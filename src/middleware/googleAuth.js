const { OAuth2Client } = require('google-auth-library');
const config = require('../config/env');
const logger = require('../utils/logger');

const client = new OAuth2Client(config.GOOGLE_CLIENT_ID);

/**
 * Middleware to verify Google ID token from request body
 * Attaches Google profile to req.user
 */
async function verifyGoogleToken(req, res, next) {
  try {
    const { idToken } = req.body;

    if (!idToken) {
      return res.status(400).json({
        success: false,
        error_code: 'MISSING_TOKEN',
        message: 'Google ID token is required'
      });
    }

    // Verify the token
    const ticket = await client.verifyIdToken({
      idToken,
      audience: config.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();

    // Attach Google profile to req.user
    req.user = {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      picture: payload.picture,
      email_verified: payload.email_verified
    };

    next();
  } catch (error) {
    logger.error('Google token verification failed:', error);
    return res.status(401).json({
      success: false,
      error_code: 'INVALID_GOOGLE_TOKEN',
      message: 'Invalid or expired Google token'
    });
  }
}

module.exports = { verifyGoogleToken };
