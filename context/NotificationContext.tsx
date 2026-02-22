import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform, Linking, Alert, AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp } from '@react-native-firebase/app';
import {
  getMessaging,
  onMessage as onFcmMessage,
  onNotificationOpenedApp as onFcmNotificationOpenedApp,
  getInitialNotification as getFcmInitialNotification,
  getToken as getFcmToken,
  onTokenRefresh as onFcmTokenRefresh,
  hasPermission as hasFcmPermission,
  requestPermission as requestFcmPermission,
  registerDeviceForRemoteMessages as registerFcmDeviceForRemoteMessages,
  AuthorizationStatus,
  FirebaseMessagingTypes,
} from '@react-native-firebase/messaging';
import notifee from '@notifee/react-native';
import { useAddDeviceToken } from '@/hooks/useDevice';
import { useLogger } from '@/context/LogtailProvider';

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  read?: boolean;
  timestamp?: number;
  data?: any;
}

const NOTIFICATION_PREF_KEY = '@notification_preference';

interface NotificationContextType {
  isEnabled: boolean;
  isLoading: boolean;
  notifications: NotificationItem[];
  checkPermission: () => Promise<void>;
  toggleNotifications: () => Promise<void>;
  markAllAsRead: () => void;
  fcmToken: string | null;
}

const NotificationContext = createContext<NotificationContextType>({
  isEnabled: false,
  isLoading: false,
  notifications: [],
  checkPermission: async () => { },
  toggleNotifications: async () => { },
  markAllAsRead: () => { },
  fcmToken: null,
});

export const useNotifications = () => useContext(NotificationContext);

const STORAGE_KEY = '@notifications';
const FCM_TOKEN_KEY = '@fcm_token';

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [hasUnread, setHasUnread] = useState(false);
  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const [isEnabled, setIsEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const addDeviceToken = useAddDeviceToken();
  const { log } = useLogger();

  useEffect(() => {
    loadNotifications();
    setupNotificationHandlers();
    requestPermission();
    setupFCMToken();
    loadNotificationPreference();

    // Add AppState listener to check permissions when app comes to foreground
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        // Add a small delay to ensure settings have been applied
        setTimeout(() => {
          checkPermission();
        }, 500);
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  const setupFCMToken = async () => {
    try {
      const fcm = getMessaging(getApp());

      // Ensure device is registered for remote messages before requesting a token
      await registerFcmDeviceForRemoteMessages(fcm);

      console.log('FCM load', fcm);
      // Get stored token
      const storedToken = await AsyncStorage.getItem(FCM_TOKEN_KEY);
      if (storedToken) {
        setFcmToken(storedToken);
      }
      console.log('FCM', storedToken);

      // Get new token
      const token = await getFcmToken(fcm);
      console.log('Token', token);
      if (token) {
        setFcmToken(token);
        await AsyncStorage.setItem(FCM_TOKEN_KEY, token);
        console.log('Token added successfully', token);
        // Send token to backend
        const res = await addDeviceToken.mutateAsync({
          token,
          platform: Platform.OS
        });
        log('Token added successfully', "info", {
          token,
          platform: Platform.OS,
          res
        });
      }

      // Listen for token refresh
      const unsubscribe = onFcmTokenRefresh(fcm, async (newToken: string) => {
        setFcmToken(newToken);
        await AsyncStorage.setItem(FCM_TOKEN_KEY, newToken);
        // Send new token to backend
        await addDeviceToken.mutateAsync({
          token: newToken,
          platform: Platform.OS
        });
      });

      console.log('Unsubscribe', unsubscribe);
      return unsubscribe;
    } catch (error: unknown) {
      console.error('Error setting up FCM token:', error);
    }
  };

  const loadNotifications = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsedNotifications = JSON.parse(stored);
        setNotifications(parsedNotifications);
        setHasUnread(parsedNotifications.some((n: NotificationItem) => !n.read));
      }
    } catch (error) {
      console.error('Error loading notifications:', error);
    }
  };

  const saveNotifications = async (updatedNotifications: NotificationItem[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedNotifications));
    } catch (error) {
      console.error('Error saving notifications:', error);
    }
  };

  const setupNotificationHandlers = () => {
    const fcm = getMessaging(getApp());
    // Foreground handler
    const unsubscribeForeground = onFcmMessage(fcm, async remoteMessage => {
      if (!remoteMessage) return;

      const newNotification: NotificationItem = {
        id: remoteMessage.messageId || Date.now().toString(),
        title: remoteMessage.notification?.title || 'New Notification',
        body: remoteMessage.notification?.body || 'You have a new notification.',
        data: remoteMessage.data,
        read: false,
        timestamp: Date.now(),
      };
      addNotification(newNotification);
    });

    // Background/Quit state handler
    const unsubscribeBackground = onFcmNotificationOpenedApp(fcm, remoteMessage => {
      if (!remoteMessage) return;

      const { messageId, notification, data } = remoteMessage;
      if (messageId && notification) {
        addNotification({
          id: messageId,
          title: notification.title || 'New Notification',
          body: notification.body || 'You have a new notification.',
          data,
          read: false,
          timestamp: Date.now(),
        });
      }
    });

    // Check if app was opened from quit state
    getFcmInitialNotification(fcm).then(remoteMessage => {
      if (!remoteMessage) return;

      const { messageId, notification, data } = remoteMessage;
      if (messageId && notification) {
        addNotification({
          id: messageId,
          title: notification.title || 'New Notification',
          body: notification.body || 'You have a new notification.',
          data,
          read: false,
          timestamp: Date.now(),
        });
      }
    }).catch(error => {
      console.error('Error getting initial notification:', error);
    });

    return () => {
      unsubscribeForeground();
      unsubscribeBackground();
    };
  };

  const loadNotificationPreference = async () => {
    try {
      const savedPref = await AsyncStorage.getItem(NOTIFICATION_PREF_KEY);
      if (savedPref !== null) {
        setIsEnabled(savedPref === 'true');
      }
      await checkPermission();
    } catch (error) {
      console.error('Error loading notification preference:', error);
    }
  };

  const checkPermission = async () => {
    try {
      setIsLoading(true);

      // For Android, ensure device is registered
      if (Platform.OS === 'android') {
        const fcm = getMessaging(getApp());
        await registerFcmDeviceForRemoteMessages(fcm);
      }

      const fcm = getMessaging(getApp());
      const authStatus = await hasFcmPermission(fcm);
      const enabled =
        authStatus === AuthorizationStatus.AUTHORIZED ||
        authStatus === AuthorizationStatus.PROVISIONAL;

      setIsEnabled(enabled);
      await AsyncStorage.setItem(NOTIFICATION_PREF_KEY, enabled.toString());

      // If enabled, ensure token is set up and sent
      if (enabled) {
        await setupFCMToken();
      }
    } catch (error) {
      console.error('Error checking notification permission:', error);
      setIsEnabled(false);
      await AsyncStorage.setItem(NOTIFICATION_PREF_KEY, 'false');
    } finally {
      setIsLoading(false);
    }
  };

  const requestPermission = async () => {
    try {
      const fcm = getMessaging(getApp());
      const authStatus = await requestFcmPermission(fcm, {
        sound: true,
        alert: true,
        badge: true,
      });

      const enabled =
        authStatus === AuthorizationStatus.AUTHORIZED ||
        authStatus === AuthorizationStatus.PROVISIONAL;

      setIsEnabled(enabled);
      await AsyncStorage.setItem(NOTIFICATION_PREF_KEY, enabled.toString());

      return enabled;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  };

  const openSettings = async () => {
    if (Platform.OS === 'ios') {
      await Linking.openURL('app-settings:');
    } else {
      await Linking.openSettings();
    }
    // No need to check permission here as the AppState listener will handle it
  };

  const toggleNotifications = async () => {
    try {
      setIsLoading(true);

      // For Android, ensure device is registered
      if (Platform.OS === 'android') {
        const fcm = getMessaging(getApp());
        await registerFcmDeviceForRemoteMessages(fcm);
      }

      const fcm = getMessaging(getApp());
      const currentStatus = await hasFcmPermission(fcm);

      // If permission is not determined, request it
      if (currentStatus === AuthorizationStatus.NOT_DETERMINED) {
        const enabled = await requestPermission();

        if (!enabled) {
          Alert.alert(
            'Notifications Disabled',
            'To receive important updates, please enable notifications in your device settings.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open Settings', onPress: openSettings }
            ]
          );
        } else {
          // If enabled now, ensure token is set up and sent
          await setupFCMToken();
        }
        return;
      }

      // If permission is denied or granted, show settings
      Alert.alert(
        currentStatus === AuthorizationStatus.AUTHORIZED ?
          'Notifications Enabled' : 'Notifications Disabled',
        'To change notification settings, please visit your device settings.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: openSettings }
        ]
      );

      // Update the state based on current permission status
      const enabled =
        currentStatus === AuthorizationStatus.AUTHORIZED ||
        currentStatus === AuthorizationStatus.PROVISIONAL;

      setIsEnabled(enabled);
      await AsyncStorage.setItem(NOTIFICATION_PREF_KEY, enabled.toString());
    } catch (error) {
      console.error('Error toggling notifications:', error);
      Alert.alert('Notifications', 'Failed to update notification settings. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const updateBadgeCount = async (count: number) => {
    try {
      if (Platform.OS === 'ios') {
        await notifee.setBadgeCount(count);
      }
    } catch (error) {
      console.error('Error updating badge count:', error);
    }
  };

  const addNotification = (notification: NotificationItem) => {
    const updatedNotifications = [notification, ...notifications];
    setNotifications(updatedNotifications);
    setHasUnread(true);
    saveNotifications(updatedNotifications);

    // Update badge count with unread notifications count
    const unreadCount = updatedNotifications.filter(n => !n.read).length;
    updateBadgeCount(unreadCount);
  };

  const markAsRead = (id: string) => {
    const updatedNotifications = notifications.map(notification =>
      notification.id === id ? { ...notification, read: true } : notification
    );
    setNotifications(updatedNotifications);
    setHasUnread(updatedNotifications.some(n => !n.read));
    saveNotifications(updatedNotifications);

    // Update badge count with unread notifications count
    const unreadCount = updatedNotifications.filter(n => !n.read).length;
    updateBadgeCount(unreadCount);
  };

  const markAllAsRead = () => {
    const updatedNotifications = notifications.map(notification => ({
      ...notification,
      read: true,
    }));
    setNotifications(updatedNotifications);
    setHasUnread(false);
    saveNotifications(updatedNotifications);

    // Reset badge count to 0
    updateBadgeCount(0);
  };

  const removeNotification = (id: string) => {
    const updatedNotifications = notifications.filter(
      notification => notification.id !== id
    );
    setNotifications(updatedNotifications);
    setHasUnread(updatedNotifications.some(n => !n.read));
    saveNotifications(updatedNotifications);

    // Update badge count with unread notifications count
    const unreadCount = updatedNotifications.filter(n => !n.read).length;
    updateBadgeCount(unreadCount);
  };

  const clearAll = () => {
    setNotifications([]);
    setHasUnread(false);
    AsyncStorage.removeItem(STORAGE_KEY);

    // Reset badge count to 0
    updateBadgeCount(0);
  };

  // Add effect to initialize badge count
  useEffect(() => {
    const initializeBadgeCount = async () => {
      const unreadCount = notifications.filter(n => !n.read).length;
      await updateBadgeCount(unreadCount);
    };

    initializeBadgeCount();
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        isEnabled,
        isLoading,
        notifications,
        checkPermission,
        toggleNotifications,
        markAllAsRead,
        fcmToken,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};
