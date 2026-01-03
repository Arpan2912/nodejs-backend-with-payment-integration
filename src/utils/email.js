const nodemailer = require('nodemailer');
const { SESClient, SendEmailCommand } = require('@aws-sdk/client-ses');
const config = require('../config/env');
const logger = require('./logger');

class EmailService {
  constructor() {
    this.mode = this.determineMode();
    
    if (this.mode === 'ses') {
      // Use AWS SES SDK
      this.sesClient = new SESClient({
        region: config.AWS_REGION || 'us-east-1',
        credentials: config.AWS_ACCESS_KEY_ID && config.AWS_SECRET_ACCESS_KEY ? {
          accessKeyId: config.AWS_ACCESS_KEY_ID,
          secretAccessKey: config.AWS_SECRET_ACCESS_KEY
        } : undefined
      });
      this.enabled = true;
      logger.info('Email service initialized with AWS SES SDK');
    } else if (this.mode === 'smtp') {
      // Use SMTP (Nodemailer)
      this.transporter = nodemailer.createTransport({
        host: config.EMAIL_HOST,
        port: config.EMAIL_PORT || 587,
        secure: config.EMAIL_PORT === 465, // true for 465, false for other ports
        auth: {
          user: config.EMAIL_USER,
          pass: config.EMAIL_PASSWORD
        },
        tls: {
          rejectUnauthorized: false // For development only
        }
      });
      this.enabled = true;
      logger.info('Email service initialized with SMTP');
    } else {
      this.enabled = false;
      logger.warn('Email credentials not configured. Email sending is disabled.');
    }
  }

  /**
   * Determine which email sending mode to use
   * Priority: AWS SES SDK > SMTP > Disabled
   */
  determineMode() {
    // Check if AWS SES SDK is configured
    if (config.USE_SES_SDK && config.AWS_ACCESS_KEY_ID && config.AWS_SECRET_ACCESS_KEY) {
      return 'ses';
    }
    
    // Check if SMTP is configured
    if (config.EMAIL_HOST && config.EMAIL_USER && config.EMAIL_PASSWORD) {
      return 'smtp';
    }
    
    return 'disabled';
  }

  /**
   * Send email via AWS SES SDK
   */
  async sendViaSES({ to, subject, text, html }) {
    try {
      const params = {
        Source: `"${config.EMAIL_FROM_NAME || 'Viper Backend'}" <${config.EMAIL_FROM || config.EMAIL_USER}>`,
        Destination: {
          ToAddresses: Array.isArray(to) ? to : [to]
        },
        Message: {
          Subject: {
            Data: subject,
            Charset: 'UTF-8'
          },
          Body: {
            Text: {
              Data: text,
              Charset: 'UTF-8'
            },
            Html: {
              Data: html || text,
              Charset: 'UTF-8'
            }
          }
        }
      };

      const command = new SendEmailCommand(params);
      const result = await this.sesClient.send(command);

      logger.info(`Email sent via SES to ${to}. MessageId: ${result.MessageId}`);
      
      return {
        success: true,
        messageId: result.MessageId
      };
    } catch (error) {
      logger.error('Failed to send email via SES:', {
        error: error.message,
        to,
        subject,
        stack: error.stack
      });
      throw new Error(`Failed to send email via SES: ${error.message}`);
    }
  }

  /**
   * Send email via SMTP (Nodemailer)
   */
  async sendViaSMTP({ to, subject, text, html }) {
    try {
      const mailOptions = {
        from: `"${config.EMAIL_FROM_NAME || 'Viper Backend'}" <${config.EMAIL_FROM || config.EMAIL_USER}>`,
        to,
        subject,
        text,
        html: html || text
      };

      const info = await this.transporter.sendMail(mailOptions);

      logger.info(`Email sent via SMTP to ${to}. MessageId: ${info.messageId}`);
      
      return {
        success: true,
        messageId: info.messageId
      };
    } catch (error) {
      logger.error('Failed to send email via SMTP:', {
        error: error.message,
        to,
        subject,
        stack: error.stack
      });
      throw new Error(`Failed to send email via SMTP: ${error.message}`);
    }
  }

  /**
   * Send email
   * @param {Object} options - Email options
   * @param {string} options.to - Recipient email address
   * @param {string} options.subject - Email subject
   * @param {string} options.text - Plain text content
   * @param {string} options.html - HTML content (optional)
   * @returns {Promise<Object>} - Send result
   */
  async sendEmail({ to, subject, text, html }) {
    if (!this.enabled) {
      logger.warn('Email service is disabled. Skipping email send.');
      
      // In development, log the email content instead of sending
      if (config.NODE_ENV === 'development') {
        logger.info(`[DEV MODE] Email would be sent to ${to}:`, {
          subject,
          text,
          html: html ? 'HTML content provided' : 'No HTML'
        });
        return { success: true, messageId: 'dev-mode-mock' };
      }
      
      throw new Error('Email service is not configured');
    }

    try {
      // Route to appropriate sending method
      if (this.mode === 'ses') {
        return await this.sendViaSES({ to, subject, text, html });
      } else if (this.mode === 'smtp') {
        return await this.sendViaSMTP({ to, subject, text, html });
      }
    } catch (error) {
      // Re-throw with context
      throw error;
    }
  }

  /**
   * Send OTP via email
   * @param {string} email - Recipient email address
   * @param {string} otp - OTP code
   * @param {string} name - User's name (optional)
   * @param {number} expiryMinutes - OTP expiry time in minutes
   * @returns {Promise<Object>} - Send result
   */
  async sendOTP(email, otp, name = 'User', expiryMinutes = 10) {
    const subject = 'Your Verification Code';
    
    const text = `
Hello ${name},

Your verification code is: ${otp}

This code will expire in ${expiryMinutes} minutes.

If you didn't request this code, please ignore this email.

Best regards,
Viper Backend Team
    `.trim();

    const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
    .otp-box { background: white; border: 2px dashed #667eea; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0; }
    .otp-code { font-size: 32px; font-weight: bold; color: #667eea; letter-spacing: 8px; }
    .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
    .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 4px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Email Verification</h1>
    </div>
    <div class="content">
      <p>Hello <strong>${name}</strong>,</p>
      
      <p>Thank you for using Viper Backend. Please use the following verification code to complete your authentication:</p>
      
      <div class="otp-box">
        <div class="otp-code">${otp}</div>
        <p style="margin: 10px 0 0 0; color: #666;">Valid for ${expiryMinutes} minutes</p>
      </div>
      
      <div class="warning">
        <strong>⚠️ Security Notice:</strong> Never share this code with anyone. Our team will never ask for your verification code.
      </div>
      
      <p>If you didn't request this code, please ignore this email or contact our support team.</p>
      
      <div class="footer">
        <p>Best regards,<br><strong>Viper Backend Team</strong></p>
        <p style="margin-top: 20px;">This is an automated email. Please do not reply to this message.</p>
      </div>
    </div>
  </div>
</body>
</html>
    `.trim();

    return await this.sendEmail({
      to: email,
      subject,
      text,
      html
    });
  }

  /**
   * Send welcome email
   * @param {string} email - Recipient email address
   * @param {string} name - User's name
   * @returns {Promise<Object>} - Send result
   */
  async sendWelcomeEmail(email, name) {
    const subject = 'Welcome to Viper Backend!';
    
    const text = `
Hello ${name},

Welcome to Viper Backend! We're excited to have you on board.

Your account has been successfully created and verified. You can now access all features of our platform.

If you have any questions, feel free to reach out to our support team.

Best regards,
Viper Backend Team
    `.trim();

    const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
    .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
    .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎉 Welcome to Viper Backend!</h1>
    </div>
    <div class="content">
      <p>Hello <strong>${name}</strong>,</p>
      
      <p>Congratulations! Your account has been successfully created.</p>
      
      <p>You now have access to all the features of our platform. We're here to help you get the most out of your experience.</p>
      
      <p>If you have any questions or need assistance, don't hesitate to contact our support team.</p>
      
      <div class="footer">
        <p>Best regards,<br><strong>Viper Backend Team</strong></p>
        <p style="margin-top: 20px;">This is an automated email. Please do not reply to this message.</p>
      </div>
    </div>
  </div>
</body>
</html>
    `.trim();

    return await this.sendEmail({
      to: email,
      subject,
      text,
      html
    });
  }

  /**
   * Send password reset email
   * @param {string} email - Recipient email address
   * @param {string} name - User's name
   * @param {string} resetToken - Password reset token
   * @param {string} resetUrl - Password reset URL
   * @returns {Promise<Object>} - Send result
   */
  async sendPasswordResetEmail(email, name, resetToken, resetUrl) {
    const subject = 'Password Reset Request';
    
    const text = `
Hello ${name},

We received a request to reset your password. Use the code below to reset your password:

Reset Code: ${resetToken}

Or click the following link:
${resetUrl}

This link will expire in 1 hour.

If you didn't request a password reset, please ignore this email or contact support if you have concerns.

Best regards,
Viper Backend Team
    `.trim();

    const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
    .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
    .token-box { background: white; border: 2px solid #667eea; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0; }
    .token { font-size: 24px; font-weight: bold; color: #667eea; letter-spacing: 4px; }
    .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
    .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 4px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🔒 Password Reset Request</h1>
    </div>
    <div class="content">
      <p>Hello <strong>${name}</strong>,</p>
      
      <p>We received a request to reset your password. Use the code below or click the button to reset your password:</p>
      
      <div class="token-box">
        <div class="token">${resetToken}</div>
        <p style="margin: 10px 0 0 0; color: #666;">Valid for 1 hour</p>
      </div>
      
      <div style="text-align: center;">
        <a href="${resetUrl}" class="button">Reset Password</a>
      </div>
      
      <div class="warning">
        <strong>⚠️ Security Notice:</strong> If you didn't request a password reset, please ignore this email or contact our support team immediately.
      </div>
      
      <div class="footer">
        <p>Best regards,<br><strong>Viper Backend Team</strong></p>
        <p style="margin-top: 20px;">This is an automated email. Please do not reply to this message.</p>
      </div>
    </div>
  </div>
</body>
</html>
    `.trim();

    return await this.sendEmail({
      to: email,
      subject,
      text,
      html
    });
  }

  /**
   * Verify email configuration
   * @returns {Promise<boolean>} - true if configuration is valid
   */
  async verifyConnection() {
    if (!this.enabled) {
      return false;
    }

    try {
      if (this.mode === 'smtp') {
        await this.transporter.verify();
        logger.info('SMTP connection verified successfully');
      } else if (this.mode === 'ses') {
        // For SES, we'll just check if we can create a command
        // Actual verification would require sending a test email
        logger.info('AWS SES SDK initialized successfully');
      }
      return true;
    } catch (error) {
      logger.error('Email service connection verification failed:', error);
      return false;
    }
  }

  /**
   * Check if email service is enabled
   * @returns {boolean}
   */
  isEnabled() {
    return this.enabled;
  }

  /**
   * Get current email sending mode
   * @returns {string} - 'ses', 'smtp', or 'disabled'
   */
  getMode() {
    return this.mode;
  }
}

module.exports = new EmailService();
