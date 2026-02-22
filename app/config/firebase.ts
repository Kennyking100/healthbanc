import { initializeApp, getApp } from '@react-native-firebase/app';
import messaging from '@react-native-firebase/messaging';
import crashlytics from '@react-native-firebase/crashlytics';
import analytics from '@react-native-firebase/analytics';


// Initialize Firebase
let app;
try {
    app = getApp();
    console.log('📱 Firebase app already initialized');
} catch (error) {
    console.log('📱 Initializing Firebase app...');
    // Initialize with default options (uses google-services.json and GoogleService-Info.plist)
    app = initializeApp({
        appId: '1:566939256556:ios:78c9ce7ae71628433787c9',
        projectId: 'healthbancmobile',
    });
    console.log('✅ Firebase app initialized successfully');
}

// Enable Crashlytics collection
crashlytics()
    .setCrashlyticsCollectionEnabled(true)
    .then(() => {
        console.log('✅ Crashlytics collection enabled');
        crashlytics().log('App started successfully');
    })
    .catch((error) => {
        console.error('❌ Failed to enable Crashlytics:', error);
    });

export { app, messaging, crashlytics, analytics };
export default app; 