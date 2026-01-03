# AWS SNS SMS Integration

This project uses AWS SNS (Simple Notification Service) to send OTP SMS messages to users.

## Setup Instructions

### 1. AWS Account Setup

1. Create an AWS account if you don't have one: https://aws.amazon.com/
2. Go to IAM (Identity and Access Management)
3. Create a new IAM user with programmatic access
4. Attach the `AmazonSNSFullAccess` policy to the user
5. Save the Access Key ID and Secret Access Key

### 2. Enable SMS in AWS SNS

1. Go to AWS SNS Console
2. Navigate to "Text messaging (SMS)" in the left sidebar
3. Click "Mobile text messaging (SMS)" settings
4. Set up SMS preferences:
   - Default message type: Transactional (for OTP)
   - Account spend limit: Set as per your requirements
   - Default sender ID: Your brand name (e.g., "VIPER")

### 3. Environment Configuration

Add the following environment variables to your `.env` file:

```env
# AWS Configuration (for SMS via SNS)
AWS_REGION=ap-south-1
AWS_ACCESS_KEY_ID=your-aws-access-key-id
AWS_SECRET_ACCESS_KEY=your-aws-secret-access-key
SMS_SENDER_ID=VIPER
```

**Important Notes:**
- **AWS_REGION**: Use the region closest to your users (e.g., `ap-south-1` for India, `us-east-1` for US)
- **SMS_SENDER_ID**: Some countries don't support sender ID customization
- **Phone Numbers**: Must be in E.164 format (e.g., +919876543210)

### 4. Testing in Development

In development mode (`NODE_ENV=development`), if AWS credentials are not configured:
- SMS sending will be skipped
- OTP will be logged in console
- OTP will be returned in API response for testing

### 5. SMS Pricing

AWS SNS charges per SMS sent. Pricing varies by country:
- India: ~$0.00645 per SMS
- US: ~$0.00645 per SMS
- Check latest pricing: https://aws.amazon.com/sns/sms-pricing/

### 6. API Usage

#### Capture Mobile Number and Send OTP
```bash
POST /api/v1/auth/capture-mobile
Content-Type: application/json

{
  "userId": "user-id-from-google-login",
  "mobileNumber": "9876543210"
}
```

The system will:
1. Format the phone number to E.164 format (+919876543210)
2. Save the mobile number to user profile
3. Generate a 6-digit OTP
4. Send the OTP via AWS SNS SMS
5. Return success response

#### Response
```json
{
  "success": true,
  "message": "OTP sent to mobile number. Please verify to continue.",
  "data": {
    "userId": "user-id",
    "otp": "123456"  // Only in development mode
  }
}
```

### 7. Phone Number Format

The SMS service includes a helper method to format phone numbers:

```javascript
// Automatic formatting
"9876543210" → "+919876543210"
"+919876543210" → "+919876543210"
```

Default country code is +91 (India). You can change it in the service if needed.

### 8. Security Best Practices

1. **Never log OTP in production** - OTP is only logged in development mode
2. **Use environment variables** - Never commit AWS credentials to Git
3. **Rotate credentials regularly** - Change AWS access keys periodically
4. **Set spend limits** - Configure SMS spend limits in AWS SNS console
5. **Monitor usage** - Set up CloudWatch alarms for unusual SMS activity

### 9. Troubleshooting

#### SMS not sending
- Check AWS credentials are correctly configured
- Verify IAM user has SNS permissions
- Check AWS region is correct
- Ensure phone number is in E.164 format
- Check AWS CloudWatch logs for errors

#### Phone number format errors
- Phone numbers must start with + and country code
- Use the `formatPhoneNumber()` helper method
- Example: `smsService.formatPhoneNumber('9876543210', '+91')`

#### Rate limiting
- AWS SNS has default rate limits
- Request limit increases through AWS Support if needed
- Implement your own rate limiting to prevent abuse

### 10. Alternative: AWS Pinpoint

For advanced SMS features (delivery reports, two-way SMS, analytics), consider using AWS Pinpoint instead of SNS.

## Support

For issues related to:
- AWS SNS setup: https://docs.aws.amazon.com/sns/
- Application issues: Check logs in `logs/` directory
