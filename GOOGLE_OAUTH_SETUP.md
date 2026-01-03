# Google OAuth Setup Guide

## Overview
The backend now supports Google OAuth authentication with two implementation options:
1. **Server-side verification** (Recommended) - Backend verifies Google ID token
2. **Passport.js** (Traditional) - Full OAuth flow with redirects

## Current Implementation: Server-side Verification

### How It Works
1. Frontend authenticates user with Google Sign-In
2. Frontend receives ID token from Google
3. Frontend sends ID token to `/api/v1/auth/google`
4. Backend verifies token and creates session
5. Backend returns access token

### Installation

```bash
npm install google-auth-library
```

### Frontend Integration Example

```javascript
// React example with @react-oauth/google
import { GoogleLogin } from '@react-oauth/google';

function LoginButton() {
  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      const response = await fetch('/api/v1/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idToken: credentialResponse.credential
        })
      });

      const data = await response.json();
      
      if (data.success) {
        // Store token
        localStorage.setItem('token', data.data.token);
        
        // Check if mobile verification needed
        if (!data.data.user.isMobileVerified) {
          // Redirect to mobile verification page
          navigate('/verify-mobile');
        } else {
          // User is fully authenticated
          navigate('/dashboard');
        }
      }
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  return (
    <GoogleLogin
      onSuccess={handleGoogleSuccess}
      onError={() => console.log('Login Failed')}
    />
  );
}
```

### API Request Format

**Endpoint:** `POST /api/v1/auth/google`

**Request Body:**
```json
{
  "idToken": "eyJhbGciOiJSUzI1NiIsImtpZCI6IjE5Zm..."
}
```

**Success Response:**
```json
{
  "success": true,
  "message": "Google authentication successful. Please verify your mobile number.",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "email": "user@example.com",
      "name": "John Doe",
      "isMobileVerified": false
    }
  }
}
```

### Environment Variables

Add to `.env`:
```env
# Google OAuth Configuration
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```

### Security Notes

1. **Token Verification**: The backend verifies the ID token with Google's servers
2. **Audience Check**: Ensures token was issued for your client ID
3. **Expiry Check**: Automatically validates token expiration
4. **No Client Secret Needed**: ID token verification only needs client ID

### Complete Auth Flow

1. **Google Login** → `POST /api/v1/auth/google` with `idToken`
   - Returns access token
   - User object with `isMobileVerified` status

2. **Mobile Verification** (if `isMobileVerified: false`)
   - `POST /api/v1/auth/capture-mobile` with `userId` and `mobileNumber`
   - OTP sent via SMS and Email

3. **Verify OTP** → `POST /api/v1/auth/verify-mobile-otp` with `userId` and `otp`
   - Creates full session
   - Returns updated access token

4. **Access Protected Routes** - Include token in Authorization header:
   ```
   Authorization: Bearer <access_token>
   ```

## Alternative: Passport.js Implementation

If you prefer traditional OAuth flow with redirects, configuration file is available at:
- `src/config/passport.js`

**Additional packages needed:**
```bash
npm install passport passport-google-oauth20 express-session
```

**App.js setup:**
```javascript
const passport = require('./config/passport');

app.use(session({ 
  secret: process.env.SESSION_SECRET, 
  resave: false, 
  saveUninitialized: false 
}));
app.use(passport.initialize());
app.use(passport.session());
```

**Route setup:**
```javascript
// Initiate Google OAuth
router.get('/google', 
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

// Google callback
router.get('/google/callback',
  passport.authenticate('google', { session: false }),
  authController.googleCallback
);
```

## Testing

### Development Mode
In development, the middleware logs verification details for debugging.

### Manual Testing with cURL

```bash
# Get a test ID token from https://developers.google.com/oauthplayground
curl -X POST http://localhost:3000/api/v1/auth/google \
  -H "Content-Type: application/json" \
  -d '{
    "idToken": "your-test-id-token"
  }'
```

### Frontend Setup

1. Set up Google Sign-In in your app
   - Visit: https://console.cloud.google.com/
   - Enable Google+ API
   - Create OAuth 2.0 Client ID
   - Add authorized JavaScript origins

2. Install Google Sign-In library:
   ```bash
   npm install @react-oauth/google
   # or
   npm install @types/gapi.auth2
   ```

3. Wrap app with GoogleOAuthProvider:
   ```javascript
   import { GoogleOAuthProvider } from '@react-oauth/google';
   
   <GoogleOAuthProvider clientId="your-client-id">
     <App />
   </GoogleOAuthProvider>
   ```

## Troubleshooting

### Error: "Invalid or expired Google token"
- Token expired (Google ID tokens are valid for 1 hour)
- Token was issued for different client ID
- Network issues contacting Google verification servers

### Error: "Google authentication failed"
- Missing idToken in request body
- Invalid JSON format
- Middleware not applied to route

### Error: "GOOGLE_CLIENT_ID not configured"
- Add GOOGLE_CLIENT_ID to .env file
- Restart server after updating .env
