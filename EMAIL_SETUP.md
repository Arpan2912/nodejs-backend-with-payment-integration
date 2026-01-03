# Email Service Integration

This project supports multiple email sending methods with automatic fallback:
- **AWS SES SDK** (Recommended for production)
- **SMTP** (Gmail, SendGrid, Mailgun, etc.)

## Sending Methods

### Method 1: AWS SES SDK (Recommended for Production)

**Advantages:**
- ✅ Better performance (native AWS SDK)
- ✅ Better deliverability rates
- ✅ Detailed analytics in AWS Console
- ✅ No SMTP port restrictions
- ✅ Automatic retry logic
- ✅ Built-in bounce/complaint handling
- ✅ Cost-effective at scale

**Setup:**

1. **Create AWS Account** and enable SES
2. **Verify Email/Domain** in SES Console
3. **Create IAM User** with SES permissions:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [{
       "Effect": "Allow",
       "Action": [
         "ses:SendEmail",
         "ses:SendRawEmail"
       ],
       "Resource": "*"
     }]
   }
   ```
4. **Configure Environment:**
   ```env
   # Enable AWS SES SDK
   USE_SES_SDK=true
   
   # AWS Credentials (same as SMS)
   AWS_REGION=us-east-1
   AWS_ACCESS_KEY_ID=your-access-key
   AWS_SECRET_ACCESS_KEY=your-secret-key
   
   # Email Settings
   EMAIL_FROM=verified@yourdomain.com
   EMAIL_FROM_NAME=Viper Backend
   ```

5. **Move Out of Sandbox** (Production):
   - By default, SES is in sandbox mode
   - Can only send to verified addresses
   - Request production access in SES Console

### Method 2: SMTP (For Gmail, SendGrid, etc.)

**Use When:**
- Quick setup for development
- Using third-party email providers
- Don't want AWS dependency

**Setup:**

```env
# Disable AWS SES SDK (use SMTP)
USE_SES_SDK=false

# SMTP Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_FROM=noreply@viper.com
EMAIL_FROM_NAME=Viper Backend
```

## Automatic Selection Logic

The service automatically chooses the best method:

1. **If `USE_SES_SDK=true` and AWS credentials exist** → Use AWS SES SDK
2. **Else if SMTP credentials exist** → Use SMTP
3. **Else** → Disable email (log to console in dev mode)

## Quick Start Examples

### Option A: AWS SES (Production)
```env
USE_SES_SDK=true
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=abc123...
EMAIL_FROM=noreply@yourdomain.com
EMAIL_FROM_NAME=Viper Backend
```

### Option B: Gmail (Development)
```env
USE_SES_SDK=false
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=xxxx-xxxx-xxxx-xxxx
EMAIL_FROM=noreply@yourdomain.com
EMAIL_FROM_NAME=Viper Backend
```

### Option C: SendGrid
```env
USE_SES_SDK=false
EMAIL_HOST=smtp.sendgrid.net
EMAIL_PORT=587
EMAIL_USER=apikey
EMAIL_PASSWORD=SG.your-api-key
EMAIL_FROM=noreply@yourdomain.com
EMAIL_FROM_NAME=Viper Backend
```

## AWS SES Setup (Detailed)

### 1. Create and Verify Email/Domain

#### Verify Single Email (Quick Start):
1. Go to AWS SES Console
2. Navigate to "Verified identities"
3. Click "Create identity"
4. Select "Email address"
5. Enter your email (e.g., noreply@yourdomain.com)
6. Click "Create identity"
7. Check your email and click verification link

#### Verify Domain (Production):
1. Go to "Verified identities" → "Create identity"
2. Select "Domain"
3. Enter your domain (e.g., yourdomain.com)
4. Enable DKIM signing (recommended)
5. Add provided DNS records to your domain
6. Wait for verification (can take up to 72 hours)

### 2. IAM User Setup
1. Go to IAM Console → Users → Create User
2. User name: `viper-ses-sender`
3. Enable "Programmatic access"
4. Attach policy: `AmazonSESFullAccess` (or create custom policy above)
5. Save Access Key ID and Secret Access Key
6. Add to `.env` file

### 3. Move Out of Sandbox (Production)
1. Go to SES Console → Account dashboard
2. Click "Request production access"
3. Fill the form:
   - Mail type: Transactional
   - Website URL: Your app URL
   - Use case description: "OTP and transactional emails"
   - Compliance: Confirm you follow best practices
4. Submit and wait for approval (24-48 hours)

### 4. Configure Bounce/Complaint Handling
1. Go to SES Console → Configuration sets
2. Create configuration set
3. Add SNS topic for bounces
4. Add SNS topic for complaints
5. Monitor and handle bounces

## Gmail SMTP Setup (Detailed)

1. Go to https://myaccount.google.com/
2. Click "Security" → Enable "2-Step Verification"
3. Go back to Security → "App passwords"
4. Select App: "Mail", Device: "Other (Custom)"
5. Enter "Viper Backend" → Generate
6. Copy 16-character password
7. Add to `.env` (without spaces)

## Comparison: SES vs SMTP

| Feature | AWS SES SDK | SMTP |
|---------|-------------|------|
| Performance | ⚡ Faster | Standard |
| Setup Complexity | Medium | Easy |
| Cost (1M emails) | ~$100 | Varies |
| Deliverability | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ |
| Analytics | ✅ Built-in | Limited |
| Bounce Handling | ✅ Automatic | Manual |
| Port Restrictions | ✅ None | ❌ May be blocked |
| Best For | Production | Development |

## Usage Examples

Check current mode:
```javascript
const emailService = require('./src/utils/email');
console.log('Email mode:', emailService.getMode()); // 'ses', 'smtp', or 'disabled'
```

## Testing in Development

In development mode (`NODE_ENV=development`), if email credentials are not configured:
- Email sending will be skipped
- Email content will be logged in console
- OTP will still be returned in API response

### 4. Available Email Templates

#### OTP Email
```javascript
await emailService.sendOTP(
  'user@example.com',
  '123456',
  'John Doe',
  10  // expiry in minutes
);
```

#### Welcome Email
```javascript
await emailService.sendWelcomeEmail(
  'user@example.com',
  'John Doe'
);
```

#### Password Reset Email
```javascript
await emailService.sendPasswordResetEmail(
  'user@example.com',
  'John Doe',
  'reset-token-123',
  'https://yourapp.com/reset-password?token=reset-token-123'
);
```

#### Custom Email
```javascript
await emailService.sendEmail({
  to: 'user@example.com',
  subject: 'Custom Subject',
  text: 'Plain text content',
  html: '<h1>HTML content</h1>'
});
```

### 5. Email Features

✅ **Beautiful HTML Templates** - Responsive design with gradients and styling  
✅ **Plain Text Fallback** - Works even if HTML is disabled  
✅ **Security Warnings** - Built-in security notices in templates  
✅ **Auto-fallback** - Logs to console if email is not configured  
✅ **Error Handling** - Graceful failure without breaking the flow  
✅ **Dual Delivery** - OTP sent via both SMS and Email  

### 6. Email Sending Flow

When a user requests OTP:
1. **Primary**: SMS sent via AWS SNS
2. **Backup**: Email sent via SMTP
3. Both methods log independently
4. User receives OTP via both channels

### 7. Gmail App Password Setup (Detailed)

1. Go to https://myaccount.google.com/
2. Click on "Security" in the left sidebar
3. Under "Signing in to Google", enable "2-Step Verification"
4. After enabling 2FA, go back to Security
5. Under "2-Step Verification", click "App passwords"
6. Select:
   - App: "Mail"
   - Device: "Other (Custom name)" → Enter "Viper Backend"
7. Click "Generate"
8. Copy the 16-character password (format: xxxx xxxx xxxx xxxx)
9. Use this password in your `.env` file (without spaces)

### 8. Troubleshooting

#### Emails not sending
- ✅ Check SMTP credentials are correct
- ✅ Verify EMAIL_HOST and EMAIL_PORT are correct
- ✅ For Gmail, ensure App Password is used (not regular password)
- ✅ For Gmail, enable "Less secure app access" if not using App Password
- ✅ Check firewall isn't blocking port 587 or 465
- ✅ Check email service logs in console

#### Gmail "Less secure apps" error
- Use App Password instead (recommended)
- OR enable "Less secure app access" in Google Account settings

#### AWS SES emails not sending
- Verify your sender email address in SES Console
- Move out of sandbox mode for production use
- Check SES sending limits and quotas
- Verify IAM permissions for SMTP

#### Connection timeout
- Try port 465 with `secure: true` instead of 587
- Check if your hosting provider blocks SMTP ports
- Try a different email provider

### 9. Email Rate Limits

Different providers have different limits:

| Provider | Free Tier Limit | Notes |
|----------|----------------|-------|
| Gmail | 500/day | For App Passwords |
| AWS SES | 62,000/month | In sandbox mode, only verified emails |
| SendGrid | 100/day | Free tier |
| Mailgun | 5,000/month | Free tier |

### 10. Best Practices

1. **Use App Passwords** - Never use your main email password
2. **Environment Variables** - Never commit credentials to Git
3. **Monitor Sending** - Track email delivery rates
4. **Handle Bounces** - Implement bounce handling
5. **SPF/DKIM/DMARC** - Set up email authentication for production
6. **Unsubscribe Links** - Add for marketing emails
7. **Test Thoroughly** - Use tools like Mailtrap for testing

### 11. Production Recommendations

For production, consider:
- **AWS SES** - Cost-effective, reliable, integrates with AWS
- **SendGrid** - Great deliverability, detailed analytics
- **Postmark** - Focused on transactional emails
- Avoid using Gmail for production (rate limits)

### 12. Verify Email Service

Add this to test your email configuration:

```javascript
const emailService = require('./src/utils/email');

// Test email connection
const testEmail = async () => {
  const isConnected = await emailService.verifyConnection();
  console.log('Email service connected:', isConnected);
  
  // Send test email
  await emailService.sendEmail({
    to: 'your-email@example.com',
    subject: 'Test Email',
    text: 'This is a test email from Viper Backend',
    html: '<h1>Test Email</h1><p>This is a test email from Viper Backend</p>'
  });
};

testEmail();
```

## Support

For email-related issues:
- Gmail: https://support.google.com/mail
- AWS SES: https://docs.aws.amazon.com/ses/
- SendGrid: https://docs.sendgrid.com/
- Application logs: Check `logs/` directory
