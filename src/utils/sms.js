const { SNSClient, PublishCommand } = require('@aws-sdk/client-sns');
const config = require('../config/env');
const logger = require('./logger');

class SMSService {
  constructor() {
    if (config.AWS_REGION && config.AWS_ACCESS_KEY_ID && config.AWS_SECRET_ACCESS_KEY) {
      this.snsClient = new SNSClient({
        region: config.AWS_REGION,
        credentials: {
          accessKeyId: config.AWS_ACCESS_KEY_ID,
          secretAccessKey: config.AWS_SECRET_ACCESS_KEY
        }
      });
      this.enabled = true;
      logger.info('AWS SNS SMS service initialized');
    } else {
      this.enabled = false;
      logger.warn('AWS SNS credentials not configured. SMS sending is disabled.');
    }
  }

  /**
   * Send SMS via AWS SNS
   * @param {string} phoneNumber - Phone number in E.164 format (e.g., +919876543210)
   * @param {string} message - SMS message content
   * @returns {Promise<Object>} - SNS publish result
   */
  async sendSMS(phoneNumber, message) {
    if (!this.enabled) {
      logger.warn('SMS service is disabled. Skipping SMS send.');
      
      // In development, log the OTP instead of sending
      if (config.NODE_ENV === 'development') {
        logger.info(`[DEV MODE] SMS would be sent to ${phoneNumber}: ${message}`);
        return { success: true, messageId: 'dev-mode-mock' };
      }
      
      throw new Error('SMS service is not configured');
    }

    try {
      // Validate phone number format (basic validation)
      if (!phoneNumber.startsWith('+')) {
        throw new Error('Phone number must be in E.164 format (e.g., +919876543210)');
      }

      const params = {
        Message: message,
        PhoneNumber: phoneNumber,
        MessageAttributes: {
          'AWS.SNS.SMS.SenderID': {
            DataType: 'String',
            StringValue: config.SMS_SENDER_ID || 'VIPER'
          },
          'AWS.SNS.SMS.SMSType': {
            DataType: 'String',
            StringValue: 'Transactional' // Use 'Promotional' for marketing messages
          }
        }
      };

      const command = new PublishCommand(params);
      const result = await this.snsClient.send(command);

      logger.info(`SMS sent successfully to ${phoneNumber}. MessageId: ${result.MessageId}`);
      
      return {
        success: true,
        messageId: result.MessageId
      };
    } catch (error) {
      logger.error('Failed to send SMS:', {
        error: error.message,
        phoneNumber,
        stack: error.stack
      });
      throw new Error(`Failed to send SMS: ${error.message}`);
    }
  }

  /**
   * Send OTP via SMS
   * @param {string} phoneNumber - Phone number in E.164 format
   * @param {string} otp - OTP code
   * @param {number} expiryMinutes - OTP expiry time in minutes
   * @returns {Promise<Object>} - SMS send result
   */
  async sendOTP(phoneNumber, otp, expiryMinutes = 10) {
    const message = `Your verification code is: ${otp}. This code will expire in ${expiryMinutes} minutes. Do not share this code with anyone.`;
    return await this.sendSMS(phoneNumber, message);
  }

  /**
   * Format phone number to E.164 format
   * @param {string} phoneNumber - Phone number (e.g., 9876543210)
   * @param {string} countryCode - Country code (e.g., +91 for India)
   * @returns {string} - Formatted phone number in E.164 format
   */
  formatPhoneNumber(phoneNumber, countryCode = '+91') {
    // Remove any non-digit characters
    const cleaned = phoneNumber.replace(/\D/g, '');
    
    // Add country code if not present
    if (!phoneNumber.startsWith('+')) {
      return `${countryCode}${cleaned}`;
    }
    
    return `+${cleaned}`;
  }

  /**
   * Check if SMS service is enabled
   * @returns {boolean}
   */
  isEnabled() {
    return this.enabled;
  }
}

module.exports = new SMSService();
