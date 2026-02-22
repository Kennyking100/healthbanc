# Healthbanc - Wellness & Health Management App

A comprehensive React Native mobile application for health and wellness management, featuring expert consultations, personalized recommendations, and wellness tracking.

## 🏥 Project Overview

Healthbanc is a mobile application built with React Native and Expo that provides users with access to health experts, personalized wellness recommendations, and comprehensive health management tools. The app focuses on connecting users with qualified health professionals for 1-on-1 consultations and personalized guidance.

## ✨ Key Features

### 🔐 Authentication & Security
- **Biometric Authentication**: Support for fingerprint and face recognition
- **Google Sign-In Integration**: Seamless login with Google accounts
- **Secure Storage**: Encrypted storage for sensitive user data
- **Session Management**: Automatic token refresh and session handling

### 👥 Expert Consultations
- **Expert Categories**: Fitness trainers, nutritionists, mental health professionals
- **Booking System**: Schedule 1-on-1 virtual sessions (30 or 60 minutes)
- **Expert Profiles**: Detailed profiles with ratings, experience, and specializations
- **Session Management**: Track upcoming and past consultations

### 🛒 E-commerce & Payments
- **Shopping Cart**: Add products and services to cart
- **Payment Integration**: Paystack payment gateway integration
- **Wallet System**: Digital wallet for managing funds
- **Order Management**: Track orders and delivery status

### 🎯 Personalization
- **Wellness Goals**: Set and track personal health objectives
- **Personalized Recommendations**: AI-driven product and service suggestions
- **Progress Tracking**: Monitor health and wellness progress
- **Customizable Profiles**: Detailed user profiles with health information

### 🔔 Notifications & Reminders
- **Push Notifications**: Real-time updates and alerts
- **Wellness Reminders**: Medication and appointment reminders
- **Custom Alarms**: Personalized notification schedules

## 🏗️ Architecture

### Tech Stack
- **Frontend**: React Native with Expo
- **State Management**: Zustand for global state
- **Navigation**: Expo Router
- **UI Components**: Custom components with theme support
- **Authentication**: Firebase Authentication
- **Payments**: Paystack API
- **Storage**: AsyncStorage with encryption

### Project Structure
```
Healthbanc/
├── app/                    # Main application screens
│   ├── (auth)/            # Authentication screens
│   ├── (pages)/           # Main app pages
│   ├── (tabs)/            # Tab navigation screens
│   └── components/        # Reusable components
├── assets/                # Images, fonts, sounds
├── components/            # Shared components
├── context/              # React Context providers
├── hooks/                # Custom React hooks
├── store/                # Zustand state stores
├── utils/                # Utility functions
└── types/                # TypeScript type definitions
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Expo CLI
- iOS Simulator (for iOS development)
- Android Studio (for Android development)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Healthbanc
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Environment Setup**
   ```bash
   # Copy environment variables
   cp .env.example .env
   
   # Configure your environment variables
   EXPO_PUBLIC_PAYSTACKKEY=your_paystack_key
   EXPO_PUBLIC_API_URL=your_api_url
   ```

4. **Start the development server**
   ```bash
   npx expo start
   ```

### Platform-Specific Setup

#### iOS
```bash
npx expo run:ios
```

#### Android
```bash
npx expo run:android
```

## 🔧 Configuration

### Environment Variables
Create a `.env` file in the root directory:

```env
EXPO_PUBLIC_PAYSTACKKEY=your_paystack_public_key
EXPO_PUBLIC_API_URL=https://your-api-domain.com
EXPO_PUBLIC_FIREBASE_CONFIG=your_firebase_config
```

### API Configuration
The app communicates with a REST API for:
- User authentication and profile management
- Expert data and booking
- Product catalog and orders
- Payment processing

## 📱 Key Components

### Authentication System
- **BiometricAuth**: Handles fingerprint and face recognition
- **GoogleSignIn**: Manages Google authentication
- **AuthContext**: Provides authentication state throughout the app

### State Management
- **UserDataStore**: Manages user profile and preferences
- **CartStore**: Handles shopping cart functionality
- **ExpertsStore**: Manages expert data and bookings
- **RemindersStore**: Handles wellness reminders

### UI Components
- **ThemeProvider**: Provides consistent theming
- **CustomModal**: Reusable modal components
- **SkeletonLoaders**: Loading states for better UX
- **PaymentComponents**: Paystack integration components

## 🔐 Security Features

### Data Protection
- **Encrypted Storage**: Sensitive data encrypted with SecureStore
- **Token Management**: Automatic token refresh and secure storage
- **Biometric Security**: Device-level authentication

### Payment Security
- **Paystack Integration**: Secure payment processing
- **Wallet Security**: Encrypted wallet transactions
- **Order Validation**: Server-side order verification

## 🧪 Testing

### Running Tests
```bash
npm test
```

### Testing Strategy
- Unit tests for utility functions
- Component testing with React Native Testing Library
- Integration tests for critical user flows

## 📦 Building for Production

### iOS Build
```bash
eas build --platform ios
```

### Android Build
```bash
eas build --platform android
```

### App Store Deployment
```bash
eas submit --platform ios
eas submit --platform android
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support, email support@healthbanc.com or create an issue in this repository.

## 🔄 Version History

- **v1.0.0**: Initial release with core features
- **v1.1.0**: Added biometric authentication
- **v1.2.0**: Enhanced expert booking system
- **v1.3.0**: Improved payment integration

---

**Built with ❤️ by the Healthbanc Team** 