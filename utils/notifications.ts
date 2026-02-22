import messaging from '@react-native-firebase/messaging';
import { Platform } from 'react-native';
import notifee, { AndroidImportance } from '@notifee/react-native';

// Request permission for notifications
export async function requestNotificationPermissions() {
    if (Platform.OS === 'ios') {
        const authStatus = await messaging().requestPermission();
        const enabled =
            authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
            authStatus === messaging.AuthorizationStatus.PROVISIONAL;

        // We still get permission using expo-notifications as well for compatibility
        // await Notifications.requestPermissionsAsync();

        return enabled;
    } else {
        // For Android, permissions are granted by default
        return true;
    }
}

// Register device for FCM
export async function registerForFCM() {
    // Set up notification channels for Android
    if (Platform.OS === 'android') {
        await messaging().createChannel({
            id: 'default',
            name: 'Default Channel',
            importance: messaging.Android.Importance.High,
            vibration: true,
        });
    }

    // Request permissions
    await requestNotificationPermissions();

    // Get the FCM token
    const fcmToken = await messaging().getToken();
    console.log('FCM Token:', fcmToken);

    // Setup token refresh listener
    messaging().onTokenRefresh(token => {
        console.log('FCM Token refreshed:', token);
        // Save to your backend
        saveTokenToBackend(token);
    });

    return fcmToken;
}

// Save token to your backend
function saveTokenToBackend(token) {
    // Replace with your API endpoint
    fetch('https://your-api.com/register-device', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            token,
            platform: Platform.OS
        }),
    }).catch(error => console.error('Error saving token:', error));
}

// Setup foreground notification handler
export function setupForegroundMessageHandler() {
    // This will display a notification when the app is in foreground
    return messaging().onMessage(async remoteMessage => {
        console.log('Foreground message received:', remoteMessage);

        // Display the notification using expo-notifications
        await Notifications.scheduleNotificationAsync({
            content: {
                title: remoteMessage.notification?.title || 'New Notification',
                body: remoteMessage.notification?.body || '',
                data: remoteMessage.data,
            },
            trigger: null, // Show immediately
        });
    });
}

// Setup background/quit state handlers
export function setupBackgroundHandlers() {
    // Handle notification opened when app is in background
    messaging().onNotificationOpenedApp(remoteMessage => {
        console.log('Background notification opened:', remoteMessage);
        // Navigate or process based on data
    });

    // Check if app was opened from a notification when in quit state
    messaging().getInitialNotification().then(remoteMessage => {
        if (remoteMessage) {
            console.log('App opened from quit state:', remoteMessage);
            // Navigate or process based on data
        }
    });
}

// Subscribe to a topic (useful for sending to multiple devices)
export async function subscribeToTopic(topic) {
    await messaging().subscribeToTopic(topic);
    console.log(`Subscribed to topic: ${topic}`);
}

// Unsubscribe from a topic
export async function unsubscribeFromTopic(topic) {
    await messaging().unsubscribeFromTopic(topic);
    console.log(`Unsubscribed from topic: ${topic}`);
}