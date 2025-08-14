# RedThread Mobile App

The RedThread mobile app provides career intelligence features including resume analysis, job search, and contract review on mobile devices.

## 🚀 Features

### Authentication System
- **Email/Password Authentication**: Secure login with email validation
- **Social Login Options**:
  - Google OAuth
  - LinkedIn OAuth  
  - Apple Sign In
- **Superuser Admin Panel**: Advanced admin features for authorized users
- **Secure Token Management**: JWT tokens with automatic refresh

### Core Features
- **Resume Analysis**: AI-powered resume insights and ATS optimization
- **Job Search**: Intelligent job matching and posting analysis
- **Contract Review**: Legal document analysis and risk assessment
- **Profile Management**: User settings and account management

## 📱 Getting Started

### Prerequisites
- Node.js 18+ installed
- Expo CLI installed globally: `npm install -g @expo/cli`
- Mobile device with Expo Go app installed

### Quick Setup

1. **Install Dependencies**:
   ```bash
   cd mobile-app
   npm run install-deps
   ```

2. **Configure Environment**:
   ```bash
   cp .env.example .env
   # Edit .env with your Auth0 credentials
   ```

3. **Start Development Server**:
   ```bash
   npm start
   # or
   expo start
   ```

4. **Open on Device**:
   - Scan QR code with Expo Go app (Android)
   - Scan QR code with Camera app (iOS)

## 🔐 Authentication Setup

The app uses **Auth0** for authentication, providing enterprise-grade security with social login support.

### Quick Auth0 Setup
1. Create free account at [auth0.com](https://auth0.com)
2. Create new "Native" application
3. Configure callback URLs and social connections
4. Copy credentials to `.env` file

**Detailed Setup**: See [AUTH_SETUP_GUIDE.md](./AUTH_SETUP_GUIDE.md)

## 🏗️ Architecture

```
mobile-app/
├── src/
│   ├── auth/                 # Authentication system
│   │   └── AuthProvider.tsx  # Auth0 integration & context
│   ├── navigation/           # App navigation
│   │   ├── AuthNavigator.tsx # Auth flow navigation
│   │   └── MainTabNavigator.tsx # Main app tabs
│   └── screens/              # App screens
│       ├── LoginScreen.tsx   # Authentication UI
│       ├── ProfileScreen.tsx # User profile
│       ├── SuperuserAdminScreen.tsx # Admin panel
│       ├── ResumeAnalysisScreen.tsx # Resume features
│       └── JobSearchScreen.tsx # Job search features
├── app/
│   └── index.tsx            # Original landing screen
├── App.tsx                  # Main app component
└── package.json            # Dependencies
```

## 🛠️ Development

### Available Scripts
- `npm start` - Start Expo development server
- `npm run android` - Open Android emulator
- `npm run ios` - Open iOS simulator
- `npm run web` - Open web version
- `npm run install-deps` - Install all required dependencies

### Key Technologies
- **React Native**: Cross-platform mobile development
- **Expo**: Development platform and build system
- **Auth0**: Authentication service with social login
- **React Navigation**: Navigation library
- **TypeScript**: Type safety and better development experience

## 👥 User Roles & Permissions

### Regular User
- Resume upload and analysis
- Job search and matching
- Profile management
- Basic app features

### Superuser Admin
- All regular user features
- User management dashboard
- System analytics and monitoring
- Content moderation tools
- System configuration access

### Admin Features
- **User Management**: View, edit, disable, delete users
- **System Health**: Monitor app performance and issues
- **Analytics**: User engagement and usage statistics
- **Settings**: App configuration and security options

## 🔒 Security Features

- **Secure Authentication**: Multi-factor authentication support
- **Token Management**: Automatic token refresh and secure storage
- **Social Login Security**: OAuth 2.0 with PKCE for social providers
- **Admin Access Control**: Role-based permissions system
- **Data Encryption**: All API communications encrypted with HTTPS

## 🚀 Deployment

### Development Testing
1. Test on physical devices using Expo Go
2. Test authentication flows with all providers
3. Verify admin features work for superusers

### Production Build
```bash
# iOS build
expo build:ios

# Android build  
expo build:android

# Or use EAS Build (recommended)
eas build --platform all
```

### App Store Deployment
- Configure app icons and splash screens
- Set up proper bundle identifiers
- Submit to Apple App Store and Google Play Store

## 📚 Documentation

- [Authentication Setup Guide](./AUTH_SETUP_GUIDE.md) - Complete Auth0 configuration
- [Dependencies Guide](./MOBILE_DEPENDENCIES.md) - Installation and troubleshooting
- [Expo Documentation](https://docs.expo.dev/) - Expo platform docs
- [Auth0 React Native](https://auth0.com/docs/quickstart/native/react-native) - Auth0 integration guide

## 🐛 Troubleshooting

### Common Issues

1. **"Expo command not found"**:
   ```bash
   npm install -g @expo/cli
   ```

2. **Metro bundler errors**:
   ```bash
   expo start --clear
   ```

3. **Authentication not working**:
   - Check Auth0 credentials in `.env`
   - Verify callback URLs match
   - Check social login app settings

4. **App won't load on device**:
   - Ensure phone and computer are on same network
   - Try tunnel mode: `expo start --tunnel`
   - Check Expo Go app is updated

### Getting Help
- Check [Expo documentation](https://docs.expo.dev/)
- Search [Stack Overflow](https://stackoverflow.com/questions/tagged/expo)
- Post issues on [GitHub](https://github.com/your-repo/issues)

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

**Built with ❤️ by the RedThread Team**