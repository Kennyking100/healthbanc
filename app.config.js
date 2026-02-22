import dotenv from 'dotenv';

// Load environment variables from the appropriate .env file based on APP_ENV
const envFile = process.env.APP_ENV
    ? process.env.APP_ENV === 'production'
        ? '.env.prod'
        : process.env.APP_ENV === 'staging'
            ? '.env.staging'
            : '.env'
    : '.env'; // Default to .env

dotenv.config({ path: envFile });

export default ({ config }) => {
    // Load vars from .env
    const appEnv = process.env.APP_ENV || 'development';
    const apiUrl = process.env.API_URL || 'https://default.api.example.com';
    const API_BASE_URL = process.env.API_BASE_URL || 'https://default.api.example.com';
    const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || 'default-google-client-id';
    const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || 'default-google-client-secret';

    return {
        ...config,
        name: 'HealthBanc',
        slug: 'healthbanc',
        version: '2.2.11',
        ios: {
            bundleIdentifier: 'com.cafeoneng.healthbanc',
            supportsTablet: true,
            googleServicesFile: "./GoogleService-Info.plist",
            infoPlist: {
                ITSAppUsesNonExemptEncryption: false,
                NSCameraUsageDescription: "This app uses the camera to scan QR codes.",
                NSLocationWhenInUseUsageDescription: "This app uses your location to provide location-based services.",
                NSPhotoLibraryAddUsageDescription: "This app uses the photo library to save images.",
                NSPhotoLibraryUsageDescription: "This app uses the photo library to select images.",
                UIBackgroundModes: ['remote-notification'],
                CFBundleURLTypes: [
                    {
                        CFBundleURLSchemes: [
                            "com.cafeoneng.healthbanc",
                            "com.googleusercontent.apps.808970187839-03kb2nu0ri2atf8ka68g8dqta2phej4v" // Your reversed client ID
                        ]
                    }
                ]
            },
            entitlements: {
                'aps-environment': process.env.APP_ENV === 'production' ? 'production' : 'development',
                'com.apple.developer.usernotifications.critical-alerts': true
            }
        },
        android: {
            package: process.env.ANDROID_PACKAGE_NAME || 'com.cafeoneng.healthbancapp',
            googleServicesFile: "./google-services.json",
            intentFilters: [
                {
                    action: "VIEW",
                    autoVerify: true,
                    data: [
                        {
                            scheme: "com.cafeoneng.healthbancapp"
                        }
                    ],
                    category: ["BROWSABLE", "DEFAULT"]
                }
            ],
            permissions: [
                "INTERNET",
                "CAMERA",
                "ACCESS_FINE_LOCATION",
                "ACCESS_COARSE_LOCATION",
                "READ_EXTERNAL_STORAGE",
                "WRITE_EXTERNAL_STORAGE"
                // Add other permissions as needed
            ]
        },
        plugins: [
            // Firebase plugins
            "@react-native-firebase/app",
            "@react-native-firebase/messaging",
            "@react-native-firebase/crashlytics",

            // Core Expo plugins
            "expo-router",
            "expo-dev-client",
            "expo-build-properties",
            // "expo-splash-screen", // Disabled since we use custom AnimatedSplash
            "expo-updates",
            "expo-font",
            "expo-localization",
            "expo-secure-store",
            "expo-web-browser",
            "expo-system-ui",

            // Media and UI plugins
            "expo-video",
            "expo-image-picker",
            "expo-camera",
            "expo-av",

            // Authentication and security
            "@react-native-google-signin/google-signin",
            "expo-apple-authentication",
            "expo-local-authentication",

            // Custom modules
            "expo-alarm-module",

            // Notifee for notifications
            // "@notifee/react-native",

            // Plugin configurations
            [
                "expo-build-properties",
                {
                    ios: {
                        useFrameworks: "static",
                        deploymentTarget: "15.1",
                        modularHeaders: true
                    },
                    android: {
                        compileSdkVersion: 35,
                        targetSdkVersion: 35,
                        buildToolsVersion: "33.0.0"
                    }
                }
            ],
            [
                "expo-router",
                {
                    root: "./app"
                }
            ],
            [
                "expo-dev-client",
                {
                    ios: {
                        bundleIdentifier: "com.cafeoneng.healthbanc"
                    },
                    android: {
                        package: "com.cafeoneng.healthbancapp"
                    }
                }
            ],
            // [
            //     "@notifee/react-native",
            //     {
            //         android: {
            //             icon: "@mipmap/ic_launcher"
            //         }
            //     }
            // ]
        ],
        extra: {
            apiUrl,
            appEnv,
            API_BASE_URL,
            GOOGLE_CLIENT_ID,
            GOOGLE_CLIENT_SECRET,
            googleClientId: "808970187839-a0pjlqg72ujlb556bqvig97v3kmd3b77.apps.googleusercontent.com",
            iosClientId: "808970187839-03kb2nu0ri2atf8ka68g8dqta2phej4v.apps.googleusercontent.com",
            androidClientId: "808970187839-89gk91fj70guo309gb02lniju05c4bf0.apps.googleusercontent.com",
            eas: {
                projectId: 'c850d052-4634-4153-b736-e6c8ded25cb9',
            },
        },
        eas: {
            projectId: 'c850d052-4634-4153-b736-e6c8ded25cb9',
        },
        updates: {
            enabled: true,
            checkAutomatically: "ON_LOAD",
            fallbackToCacheTimeout: 0,
            url: "https://u.expo.dev/c850d052-4634-4153-b736-e6c8ded25cb9"
        },
        runtimeVersion: {
            policy: "appVersion"
        },
        orientation: "portrait",
        icon: "./assets/images/HB.png",
        userInterfaceStyle: "automatic",
        splash: {
            image: "./assets/images/splash.png",
            resizeMode: "cover",
            backgroundColor: "#2563EB",
            android: {
                image: "./assets/images/splash.png"
            },
            ios: {
                image: "./assets/images/splash.png"
            }
        },
        assetBundlePatterns: [
            "**/*"
        ],
    };
};