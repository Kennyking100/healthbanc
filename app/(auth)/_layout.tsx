import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ActivityIndicator, View } from 'react-native';

export default function AuthLayout() {
  const [isFirstLaunch, setIsFirstLaunch] = useState<boolean | null>(null);

  useEffect(() => {
    const checkFirstLaunch = async () => {
      try {
        const isFirstTime = await AsyncStorage.getItem('firstTimeUserCheckStore');
        console.log('isFirstTime:', isFirstTime); // Debugging line

        if (isFirstTime === null) {
          // First launch, set the flag and move forward
          console.log('First time user detected'); // Debugging line
          await AsyncStorage.setItem('firstTimeUserCheckStore', 'false');
          setIsFirstLaunch(true); // Indicate that it's the first launch
        } else {
          console.log('Returning user'); // Debugging line
          setIsFirstLaunch(false); // Returning user, not first launch
        }
      } catch (error) {
        console.error('Error checking first launch:', error);
        setIsFirstLaunch(false); // Fallback to false in case of error
      }
    };

    checkFirstLaunch();
  }, []);

  // While checking AsyncStorage, show the loading indicator
  if (isFirstLaunch === null) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#000" />
      </View>
    );
  }

  console.log('isFirstLaunch:', isFirstLaunch); // Debugging line

  // Conditional rendering based on first launch state
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {isFirstLaunch ? (
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      ) : (
        <Stack.Screen name="login" options={{ headerShown: false }} />
      )}
      <Stack.Screen name="forgot-password" options={{ headerShown: false }} />
      <Stack.Screen name="signup" options={{ headerShown: false }} />
      <Stack.Screen name="verify-email" options={{ headerShown: false }} />
      <Stack.Screen name="success" options={{ headerShown: false }} />
    </Stack>
  );
}
