# RedThread Mobile App Authentication Setup Guide

This guide will help you set up authentication for the RedThread mobile app using Auth0, a premium authentication service.

## Why Auth0?

Auth0 is a comprehensive identity platform that provides:
- **Social Logins**: Google, LinkedIn, Apple, Facebook, Twitter, GitHub, and 30+ more
- **Enterprise SSO**: SAML, Active Directory, LDAP, Azure AD
- **Security Features**: Multi-factor authentication, breached password detection, bot detection
- **User Management**: Built-in dashboard for user administration
- **Scalability**: Handles millions of users with 99.99% uptime SLA
- **Compliance**: SOC 2, GDPR, HIPAA compliant
- **Analytics**: User insights and authentication analytics

## Step-by-Step Setup

### 1. Create Auth0 Account

1. Go to [https://auth0.com](https://auth0.com)
2. Click "Sign up" and create a free account
3. Choose a tenant domain (e.g., `redthread-dev.us.auth0.com`)

### 2. Create Native Application

1. In Auth0 Dashboard, go to "Applications"
2. Click "Create Application"
3. Name it "RedThread Mobile App"
4. Select "Native" as application type
5. Click "Create"

### 3. Configure Application Settings

In your new application settings:

#### Basic Information
- **Name**: RedThread Mobile App
- **Description**: Career Intelligence Platform - Mobile App
- **Application Type**: Native
- **Token Endpoint Authentication Method**: None

#### URLs
- **Allowed Callback URLs**:
  ```
  com.yourcompany.redthread://dev-xxxxx.us.auth0.com/ios/com.yourcompany.redthread/callback,
  com.yourcompany.redthread://dev-xxxxx.us.auth0.com/android/com.yourcompany.redthread/callback
  ```

- **Allowed Logout URLs**:
  ```
  com.yourcompany.redthread://dev-xxxxx.us.auth0.com/ios/com.yourcompany.redthread/callback,
  com.yourcompany.redthread://dev-xxxxx.us.auth0.com/android/com.yourcompany.redthread/callback
  ```

- **Allowed Web Origins**: Leave empty for mobile apps

#### Advanced Settings
- **Grant Types**: 
  - ✅ Authorization Code
  - ✅ Refresh Token
  - ✅ Implicit (for social logins)

### 4. Set Up Social Connections

#### Google OAuth
1. Go to "Authentication" > "Social" in Auth0 dashboard
2. Click on Google connection
3. Create a Google OAuth app in [Google Cloud Console](https://console.cloud.google.com/):
   - Enable Google+ API
   - Create OAuth 2.0 credentials
   - Add authorized redirect URI: `https://your-auth0-domain.auth0.com/login/callback`
4. Copy Client ID and Client Secret to Auth0 Google connection
5. Enable the connection for your RedThread app

#### LinkedIn OAuth
1. In Auth0 dashboard, click on LinkedIn connection
2. Create a LinkedIn app at [LinkedIn Developers](https://www.linkedin.com/developers/):
   - Add redirect URL: `https://your-auth0-domain.auth0.com/login/callback`
   - Request "Sign In with LinkedIn" product
3. Copy Client ID and Client Secret to Auth0 LinkedIn connection
4. Enable the connection for your RedThread app

#### Apple Sign In
1. In Auth0 dashboard, click on Apple connection
2. Set up Apple Sign In in [Apple Developer Console](https://developer.apple.com/):
   - Create App ID with Sign In with Apple capability
   - Create Services ID
   - Generate and download private key
3. Configure Auth0 Apple connection with:
   - Team ID
   - Client ID (Services ID)
   - Key ID
   - Private Key (upload the .p8 file)
4. Enable the connection for your RedThread app

### 5. Configure User Management

#### Custom Claims
Add custom claims for superuser functionality:

1. Go to "Actions" > "Flows" > "Login"
2. Create a new action:

```javascript
exports.onExecutePostLogin = async (event, api) => {
  const namespace = 'https://redthread.app';
  
  // Add custom claims to tokens
  if (event.user.app_metadata) {
    api.idToken.setCustomClaim(`${namespace}/roles`, event.user.app_metadata.roles || ['user']);
    api.idToken.setCustomClaim(`${namespace}/is_superuser`, event.user.app_metadata.is_superuser || false);
  }
  
  // Add user metadata
  if (event.user.user_metadata) {
    api.idToken.setCustomClaim(`${namespace}/user_metadata`, event.user.user_metadata);
  }
};
```

#### User Roles
1. Go to "User Management" > "Roles"
2. Create roles:
   - **user**: Basic user role
   - **premium**: Premium user role
   - **admin**: Admin user role
   - **superuser**: Superuser admin role

### 6. Install Dependencies

Install the required packages for React Native:

```bash
cd mobile-app
npm install react-native-auth0 @react-navigation/native @react-navigation/stack @react-navigation/bottom-tabs
```

For Expo projects:
```bash
expo install expo-auth-session expo-crypto expo-web-browser
```

### 7. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your Auth0 credentials:

```env
AUTH0_DOMAIN=your-auth0-domain.auth0.com
AUTH0_CLIENT_ID=your_auth0_client_id
API_BASE_URL=https://your-redthread-backend.com
```

### 8. Update App Configuration

For Expo projects, update `app.json`:

```json
{
  "expo": {
    "scheme": "com.yourcompany.redthread",
    "plugins": [
      [
        "expo-auth-session",
        {
          "scheme": "com.yourcompany.redthread"
        }
      ]
    ]
  }
}
```

### 9. Test Authentication

1. Start your mobile app: `expo start`
2. Test the login flow with email/password
3. Test social logins (Google, LinkedIn, Apple)
4. Verify user profile and claims are returned correctly

### 10. Production Setup

For production deployment:

1. **Update Callback URLs** with production app scheme
2. **Enable Production Social Apps** (not development/sandbox)
3. **Configure Custom Domain** for professional branding
4. **Set up Monitoring** in Auth0 dashboard
5. **Configure Rate Limiting** for security
6. **Set up Alerts** for suspicious activity

## Superuser Admin Setup

To create superuser admins:

1. Go to "User Management" > "Users" in Auth0 dashboard
2. Find or create the user
3. Click on the user to edit
4. Go to "Metadata" tab
5. Add to `app_metadata`:

```json
{
  "roles": ["user", "admin", "superuser"],
  "is_superuser": true
}
```

6. Save changes

## Security Best Practices

1. **Enable MFA**: Require multi-factor authentication for admin users
2. **Monitor Logs**: Set up alerts for failed login attempts
3. **Regular Updates**: Keep Auth0 SDK and dependencies updated
4. **Token Security**: Use secure storage for tokens
5. **Network Security**: Use HTTPS for all API calls
6. **Data Privacy**: Configure appropriate data retention policies

## Support

- **Auth0 Documentation**: [https://auth0.com/docs](https://auth0.com/docs)
- **React Native Auth0 SDK**: [https://auth0.com/docs/quickstart/native/react-native](https://auth0.com/docs/quickstart/native/react-native)
- **Auth0 Community**: [https://community.auth0.com](https://community.auth0.com)

## Troubleshooting

### Common Issues

1. **Callback URL Mismatch**: Ensure callback URLs match exactly between Auth0 and app config
2. **Social Login Fails**: Check social app credentials and redirect URLs
3. **Token Expiry**: Implement proper token refresh logic
4. **Deep Linking Issues**: Verify app scheme configuration
5. **Network Errors**: Check API endpoints and CORS settings

### Debug Steps

1. Enable Auth0 debug logs
2. Check network requests in developer tools
3. Verify token contents using JWT debugger
4. Test authentication flow in Auth0 dashboard
5. Check mobile app logs for specific errors

## Cost Considerations

Auth0 pricing tiers:

- **Free**: Up to 7,000 active users
- **Essential**: $35/month for up to 1,000 active users
- **Professional**: $240/month for up to 1,000 active users
- **Enterprise**: Custom pricing

Features included in paid plans:
- Advanced security features
- Custom domains
- SAML/Enterprise connections  
- Advanced user search
- Email customization
- Priority support

Choose the tier that best fits your expected user base and required features.