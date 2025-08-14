# Mobile App Dependencies Installation Guide

This document outlines all the dependencies needed for the RedThread mobile app to function properly.

## Core Dependencies

### React Native & Expo
```bash
npm install expo@~52.0.0
npm install react@18.3.1 
npm install react-native@~0.76.0
```

### Navigation
```bash
npm install @react-navigation/native@^6.1.0
npm install @react-navigation/stack@^6.3.0
npm install @react-navigation/bottom-tabs@^6.5.0

# For Expo managed workflow:
expo install react-native-screens react-native-safe-area-context
expo install react-native-gesture-handler
```

### Authentication (Auth0)
```bash
npm install react-native-auth0@^3.0.0

# For Expo managed workflow:
expo install expo-auth-session expo-crypto expo-web-browser
```

### UI Components & Icons
```bash
expo install @expo/vector-icons
npm install react-native-elements@^3.4.3
```

### Development Dependencies
```bash
npm install --save-dev @types/react@~18.2.45
npm install --save-dev @types/react-native@~0.73.0
npm install --save-dev typescript@^5.0.0
```

## Full Installation Script

Run this script to install all dependencies at once:

```bash
#!/bin/bash

# Navigate to mobile app directory
cd mobile-app

# Initialize npm if package.json doesn't exist
if [ ! -f package.json ]; then
    npm init -y
fi

# Install Expo CLI globally if not installed
npm install -g @expo/cli

# Install core dependencies
npm install expo@~52.0.0
npm install react@18.3.1 
npm install react-native@~0.76.0

# Install navigation
npm install @react-navigation/native@^6.1.0
npm install @react-navigation/stack@^6.3.0
npm install @react-navigation/bottom-tabs@^6.5.0

# Install Expo-specific navigation dependencies
expo install react-native-screens react-native-safe-area-context
expo install react-native-gesture-handler

# Install authentication
npm install react-native-auth0@^3.0.0
expo install expo-auth-session expo-crypto expo-web-browser

# Install UI components
expo install @expo/vector-icons
npm install react-native-elements@^3.4.3

# Install development dependencies
npm install --save-dev @types/react@~18.2.45
npm install --save-dev @types/react-native@~0.73.0
npm install --save-dev typescript@^5.0.0

echo "All dependencies installed successfully!"
echo "Run 'expo start' to start the development server"
```

## Package.json Template

Here's what your `package.json` should look like after installation:

```json
{
  "name": "redthread-mobile",
  "version": "1.0.0",
  "description": "RedThread Career Intelligence Platform - Mobile App",
  "main": "node_modules/expo/AppEntry.js",
  "scripts": {
    "start": "expo start",
    "android": "expo start --android",
    "ios": "expo start --ios",
    "web": "expo start --web",
    "build:ios": "expo build:ios",
    "build:android": "expo build:android"
  },
  "keywords": [
    "react-native",
    "expo",
    "career",
    "resume",
    "job-search"
  ],
  "author": "RedThread Team",
  "license": "MIT",
  "dependencies": {
    "expo": "~52.0.0",
    "react": "18.3.1",
    "react-native": "~0.76.0",
    "@react-navigation/native": "^6.1.0",
    "@react-navigation/stack": "^6.3.0",
    "@react-navigation/bottom-tabs": "^6.5.0",
    "react-native-screens": "~4.0.0",
    "react-native-safe-area-context": "~4.8.0",
    "react-native-gesture-handler": "~2.16.0",
    "react-native-auth0": "^3.0.0",
    "expo-auth-session": "~6.0.0",
    "expo-crypto": "~14.0.0",
    "expo-web-browser": "~14.0.0",
    "@expo/vector-icons": "^14.0.0",
    "react-native-elements": "^3.4.3"
  },
  "devDependencies": {
    "@types/react": "~18.2.45",
    "@types/react-native": "~0.73.0",
    "typescript": "^5.0.0"
  },
  "private": true
}
```

## App.json Configuration

Update your `app.json` for proper Expo configuration:

```json
{
  "expo": {
    "name": "RedThread",
    "slug": "redthread-mobile",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "userInterfaceStyle": "light",
    "splash": {
      "image": "./assets/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#ffffff"
    },
    "assetBundlePatterns": [
      "**/*"
    ],
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.yourcompany.redthread"
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#FFFFFF"
      },
      "package": "com.yourcompany.redthread"
    },
    "web": {
      "favicon": "./assets/favicon.png"
    },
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

## Verification Steps

After installation, verify everything is working:

1. **Check Expo installation**:
   ```bash
   expo --version
   ```

2. **Start the development server**:
   ```bash
   cd mobile-app
   expo start
   ```

3. **Test on device**:
   - Install "Expo Go" app on your phone
   - Scan the QR code from the development server
   - Verify the app loads without errors

4. **Check TypeScript compilation**:
   ```bash
   npx tsc --noEmit
   ```

## Troubleshooting

### Common Issues

1. **Metro bundler errors**:
   ```bash
   expo start --clear
   ```

2. **Node modules issues**:
   ```bash
   rm -rf node_modules
   npm install
   ```

3. **Expo cache issues**:
   ```bash
   expo start --clear
   ```

4. **iOS simulator issues**:
   ```bash
   expo install expo-dev-client
   ```

### Platform-Specific Notes

#### iOS Development
- Requires Xcode installed on macOS
- iOS Simulator comes with Xcode
- For device testing, need Apple Developer account

#### Android Development
- Requires Android Studio
- Android emulator setup through Android Studio
- USB debugging enabled for device testing

## Next Steps

After dependencies are installed:

1. Configure authentication with Auth0 (see `AUTH_SETUP_GUIDE.md`)
2. Set up environment variables (copy `.env.example` to `.env`)
3. Test the authentication flow
4. Build and test on physical devices
5. Set up app store deployment pipeline

## Support

If you encounter issues:

1. Check Expo documentation: https://docs.expo.dev/
2. React Navigation docs: https://reactnavigation.org/
3. Auth0 React Native docs: https://auth0.com/docs/quickstart/native/react-native
4. Stack Overflow for specific error messages
5. GitHub issues for package-specific problems