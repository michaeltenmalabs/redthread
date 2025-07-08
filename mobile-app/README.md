# RedThread Mobile App

A React Native mobile application for career intelligence and analysis.

## Project Structure

```
mobile-app/
├── app/                    # Expo Router screens
│   ├── _layout.tsx        # Root navigation layout
│   ├── index.tsx          # Landing/onboarding screen
│   ├── questionnaire.tsx  # 20-30 question career assessment
│   ├── paywall.tsx        # Subscription/payment screen
│   └── dashboard.tsx      # Main app dashboard
├── assets/                # Images, icons, fonts
├── components/            # Reusable UI components
├── services/              # API connections to backend
├── types/                 # TypeScript type definitions
└── utils/                 # Utility functions
```

## Features

### 1. Landing Screen
- Clean, professional onboarding experience
- Optional sign up/login
- Value proposition presentation
- Get Started CTA leading to questionnaire

### 2. Career Assessment Questionnaire
- 20-30 page mobile-optimized questionnaire
- Progress tracking and smooth navigation
- Career stage, industry, goals assessment
- Personalized insights collection

### 3. Paywall
- Subscription plans (monthly/yearly)
- Feature comparison
- Stripe payment integration
- Free trial offering

### 4. Premium Dashboard
- Access to Resume Analysis
- Job Posting Analysis
- Contract Review
- Recent analysis history

## Technical Implementation

### Backend Integration
- Connects to existing Express.js API
- Reuses AI analysis endpoints
- User authentication and profiles
- Subscription management

### Mobile-First Design
- Native iOS/Android experience
- Gesture-based navigation
- Optimized for mobile screens
- Smooth animations and transitions

### Monetization
- Freemium model with paywall
- Subscription tiers
- Premium feature unlocking
- Revenue tracking

## Development Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start development server:
   ```bash
   npm start
   ```

3. Run on device/simulator:
   ```bash
   npm run ios    # iOS simulator
   npm run android # Android emulator
   ```

## Deployment

### App Store Deployment
- Uses Expo Application Services (EAS)
- Automated build and submission
- TestFlight beta testing
- Production app store release

### Configuration
- Bundle ID: `com.redthread.career`
- App Name: "RedThread Career Intelligence"
- Supports iOS and Android
- Portrait orientation only

## Next Steps

1. **Add Dependencies**: Navigation, payment processing, UI components
2. **Design System**: Create consistent mobile UI components
3. **API Integration**: Connect to existing backend services
4. **Payment Setup**: Integrate Stripe for subscriptions
5. **Testing**: Device testing and optimization
6. **Store Submission**: Prepare for App Store and Google Play

This mobile app will transform the existing web platform into a premium mobile experience with sophisticated onboarding and monetization.