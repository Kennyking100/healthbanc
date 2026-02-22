import { useEffect, useRef, useState } from 'react';
import { Stack, SplashScreen, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { ThemeProvider } from '@/context/ThemeContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { NotificationProvider } from '@/context/NotificationContext';
import { OnboardingProvider } from '@/context/OnboardingContext';
import { UserDataProvider } from '@/context/UserContext';
import { WellnessProvider } from '@/context/WellnessContext';
import { CartProvider } from '@/context/CartContext';
import crashlytics from '@react-native-firebase/crashlytics';
import notifee, { EventType } from '@notifee/react-native';
import Toast from 'react-native-toast-message';
import ActiveAlarmModal from './components/ActiveAlarmModal';
import analytics from '@react-native-firebase/analytics';
import { Linking } from 'react-native';


import {
  useFonts,
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
} from '@expo-google-fonts/poppins';
import { AnimatedSplash } from '@/components/AnimatedSplash';
import { OnboardingVideo } from '@/components/VideoSplash';

import { View, Platform, AppState } from 'react-native';
// import { configurePushNotifications, registerForPushNotificationsAsync } from '@/utils/notifications';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { store, persistor } from '@/store';
import { initializeUserDataStore, useFetchUserData } from '@/store/userDataStore';

import { useAutoRefresh } from '@/hooks/useTokenRefresher';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RemindersProvider } from '@/context/RemindersContext';
import { AppProvider } from '@/context/AppProvider';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useReminderStore } from '@/store/reminderStore';
import { initializeUserSession } from '@/store/reminderStore';

// Global error handler to catch native module crashes (DEV only)
if (__DEV__) {
  const ErrorUtilsGlobal: any = (globalThis as any).ErrorUtils;
  if (ErrorUtilsGlobal?.getGlobalHandler && ErrorUtilsGlobal?.setGlobalHandler) {
    const originalGlobalHandler = ErrorUtilsGlobal.getGlobalHandler();
    ErrorUtilsGlobal.setGlobalHandler((error: any, isFatal: boolean) => {
      console.error('🔴 GLOBAL ERROR CAUGHT:', {
        message: error?.message,
        stack: error?.stack,
        isFatal,
        name: error?.name,
      });

      try {
        crashlytics().recordError(error);
        crashlytics().log(`Fatal error: ${isFatal}, Message: ${error?.message}`);
      } catch { }

      originalGlobalHandler?.(error, isFatal);
    });
  }
}

SplashScreen.preventAutoHideAsync();

export const FrameworkReadyWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  useFrameworkReady();
  useAutoRefresh();
  return children;
};
const triggerCrash = () => {
  crashlytics().crash();
};

// Add this before the RootLayout component

// onBackgroundEvent is Android-only; guard to avoid iOS native crashes
if (Platform.OS === 'android') {
  notifee.onBackgroundEvent(async ({ type, detail }) => {
    console.log('Background notification event:', detail);
    const { notification, pressAction } = detail;
    const store = useReminderStore.getState();

    if (type === EventType.DELIVERED && notification?.data?.isAlarm === 'true') {
      const reminderId = String(notification.data.reminderId);
      console.log('Processing alarm notification for reminder:', reminderId);

      const userReminders = store.getCurrentUserReminders();
      const reminder = userReminders.find(r => r.id === reminderId);

      if (reminder && reminder.setAlarm) {
        console.log('Starting alarm sound for reminder:', reminderId);
        // For Android, the native AlarmManager will handle the sound

        await store.startAlarmSound(reminder);

      }
    }

    if (type === EventType.ACTION_PRESS) {
      const actionId = pressAction?.id;
      const reminderId = String(notification?.data?.reminderId);

      if (actionId === 'stop_alarm' && reminderId) {
        console.log('Stopping alarm for reminder:', reminderId);
        await store.stopAlarmSound(reminderId);
        await store.cancelAlarm(reminderId);
      } else if (actionId === 'snooze_alarm' && reminderId) {
        console.log('Snoozing alarm for reminder:', reminderId);
        await store.stopAlarmSound(reminderId);
        await store.snoozeAlarm(reminderId);
      }
    }

    if (type === EventType.DISMISSED && notification?.data?.isAlarm === 'true') {
      const reminderId = String(notification.data.reminderId);
      console.log('Alarm notification dismissed for reminder:', reminderId);
      await store.stopAlarmSound(reminderId);
    }
  });
}

useEffect(() => {
  const handleDeepLink = ({ url }: { url: string }) => {
    // Parse URL and track attribution
    const urlParams = new URLSearchParams(url.split('?')[1]);
    const gclid = urlParams.get('gclid');
    const utm_source = urlParams.get('utm_source');

    if (gclid) {
      analytics().logEvent('ad_click', {
        gclid: gclid,
        utm_source: utm_source
      });
    }
  };

  const subscription = Linking.addEventListener('url', handleDeepLink);
  return () => subscription?.remove();
}, []);
// Foreground notification handler
notifee.onForegroundEvent(async ({ type, detail }) => {
  console.log('Foreground notification event:', detail);
  const { notification } = detail;
  const store = useReminderStore.getState();
  if (type === EventType.DELIVERED && notification?.data) {
    const { userId } = notification.data;
    console.log('Notification delivered for user:', userId);
  }
  if (type === EventType.DISMISSED && notification?.data) {
    const { userId } = notification.data;
    console.log('Notification dismissed for user:', userId);
  }
  if (type === EventType.PRESS && notification?.data) {
    const { userId } = notification.data;
    console.log('Notification pressed for user:', userId);
  }
  switch (type) {
    case EventType.DELIVERED:
      console.log('Notification delivered:', detail);
      if (detail.notification?.data?.isAlarm === 'true') {
        const reminderId = String(detail.notification.data.reminderId);
        console.log('Processing alarm notification for reminder:', reminderId);

        const userReminders = store.getCurrentUserReminders();
        const reminder = userReminders.find(r => r.id === reminderId);

        if (reminder && reminder.setAlarm) {
          console.log('Starting alarm sound for reminder:', reminderId);
          await store.startAlarmSound(reminder);
        }
      }
      break;

    case EventType.ACTION_PRESS:
      console.log('Notification action pressed:', detail);
      const actionId = detail.pressAction?.id;
      const reminderId = String(detail.notification?.data?.reminderId);

      if (actionId === 'stop_alarm' && reminderId) {
        console.log('Stopping alarm for reminder:', reminderId);
        await store.stopAlarmSound(reminderId);
        await store.cancelAlarm(reminderId);
      } else if (actionId === 'snooze_alarm' && reminderId) {
        console.log('Snoozing alarm for reminder:', reminderId);
        await store.stopAlarmSound(reminderId);
        await store.snoozeAlarm(reminderId);
      }
      break;

    case EventType.DISMISSED:
      console.log('Notification dismissed:', detail);
      const dismissedReminderId = String(detail.notification?.data?.reminderId);
      if (dismissedReminderId) {
        console.log('Stopping sound for dismissed reminder:', dismissedReminderId);
        await store.stopAlarmSound(dismissedReminderId);
      }
      break;

    default:
      console.log('Unhandled notification event type:', type);
  }
});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes default
      gcTime: 10 * 60 * 1000, // 10 minutes garbage collection (formerly cacheTime)
      retry: 2,
      refetchOnWindowFocus: false, // Disable for mobile apps
      refetchOnReconnect: true,
      refetchOnMount: true,
    },
    mutations: {
      retry: 1,
    },
  },
});

// Main app layout component that uses the OnboardingProvider
export default function RootLayout() {
  const [appState, setAppState] = useState<'loading' | 'video' | 'splash' | 'ready'>('loading');
  const [isFirstTimeUser, setIsFirstTimeUser] = useState<boolean | null>(null);
  const hasChecked = useRef(false);
  const router = useRouter();
  const segments = useSegments() as string[];
  const { currentlyPlayingAlarm } = useReminderStore();
  const { fetchAndUpdateUserData } = useFetchUserData();

  useEffect(() => {
    // Initialize app state listeners and cleanup on unmount
    const cleanup = initializeUserDataStore();
    return cleanup;
  }, []);
  const { currentUserId, setCurrentUser } = useReminderStore();

  useEffect(() => {
    // Initialize user session if user is already logged in
    const initializeApp = async () => {
      const savedUserId = await AsyncStorage.getItem('currentUserId');
      if (savedUserId && !currentUserId) {
        await initializeUserSession(savedUserId);
      }
      // After session init, resync reminder schedules
      try {
        await useReminderStore.getState().resyncSchedules();
      } catch (e) {
        console.log('Resync schedules error after init', e);
      }
    };

    initializeApp();
  }, []);
  useEffect(() => {
    analytics().setUserId(currentUserId);
    analytics().setUserProperties({
      user_type: 'premium',
      signup_method: 'google'
    });
  }, [currentUserId]);
  useEffect(() => {
    if (appState !== 'ready') return;

    const checkAccessToken = async () => {
      try {
        const accessToken = await AsyncStorage.getItem('access_token');
        const expiryTime = await AsyncStorage.getItem('expiry_time');

        if (accessToken && expiryTime) {
          const now = Date.now();
          const expiry = parseInt(expiryTime, 10);

          if (now < expiry) {
            // If not already on /tabs, redirect
            if (!segments.includes('(tabs)')) {
              router.replace('/(tabs)');
            }
            return;
          }
        }
        // If token is missing or expired and user is on /tabs, redirect to login
        if (segments.includes('(tabs)')) {
          router.replace('/(auth)/login');
        }
      } catch (e) {
        console.error('Error checking token expiry:', e);
      }
    };

    checkAccessToken();
  }, [appState]);

  const [fontsLoaded, fontError] = useFonts({
    'Inter-Regular': Inter_400Regular,
    'Inter-SemiBold': Inter_600SemiBold,
    'Inter-Bold': Inter_700Bold,
    'Poppins-Regular': Poppins_400Regular,
    'Poppins-Medium': Poppins_500Medium,
    'Poppins-SemiBold': Poppins_600SemiBold,
  });

  useEffect(() => {
    async function initializeApp() {
      // await configurePushNotifications();
      // await registerForPushNotificationsAsync();
    }
    initializeApp();
  }, []);

  useEffect(() => {
    const checkFirstLaunch = async () => {
      if (hasChecked.current) return;

      try {
        const firstTime = await AsyncStorage.getItem('firstTimeUserCheckStore');
        const isFirstTime = firstTime === null;

        setIsFirstTimeUser(isFirstTime);

        if (isFirstTime) {
          setAppState('video');
        } else {
          setAppState('splash');
        }
      } catch (err) {
        console.error('❌ First launch check failed:', err);
        setIsFirstTimeUser(false);
        setAppState('splash');
      } finally {
        hasChecked.current = true;
      }
    };

    if (fontsLoaded || fontError) {
      checkFirstLaunch();
    }
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    if ((appState === 'video' || appState === 'splash' || appState === 'ready') && (fontsLoaded || fontError)) {
      SplashScreen.hideAsync();
    }
  }, [appState, fontsLoaded, fontError]);

  const handleVideoComplete = () => {
    setAppState('ready');
  };

  const handleSplashComplete = () => {
    setAppState('ready');
  };

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        fetchAndUpdateUserData();
        // Resync reminders when app returns to foreground
        useReminderStore.getState().resyncSchedules().catch(() => { });
      }
    });
    // Optionally, fetch once on mount
    fetchAndUpdateUserData();
    return () => {
      subscription.remove();
    };
  }, []);

  if (!fontsLoaded && !fontError) return null;
  if (appState === 'loading') return null;

  if (appState === 'video') {
    return <OnboardingVideo onComplete={handleVideoComplete} />;
  }

  if (appState === 'splash') {
    return (
      <View style={{ flex: 1 }}>
        <AnimatedSplash onComplete={handleSplashComplete} />
      </View>
    );
  }

  // The app is ready to show the main content
  return (
    <QueryClientProvider client={queryClient}>
      <Provider store={store}>
        <RemindersProvider>
          <PersistGate loading={null} persistor={persistor}>
            <FrameworkReadyWrapper>
              <AppProvider isFirstTimeUser={isFirstTimeUser}>
                <CartProvider>
                  <Stack screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="index" redirect />
                    <Stack.Screen name="(auth)" />
                    <Stack.Screen name="(tabs)" />
                    <Stack.Screen name="(pages)" />
                    <Stack.Screen name="+not-found" options={{ presentation: 'modal' }} />
                  </Stack>
                  <StatusBar style="auto" />
                  <Toast />
                  <ActiveAlarmModal
                    isVisible={!!currentlyPlayingAlarm}
                    onClose={() => { }}
                  />
                </CartProvider>
              </AppProvider>
            </FrameworkReadyWrapper>
          </PersistGate>
        </RemindersProvider>
      </Provider>
    </QueryClientProvider>
  );
}