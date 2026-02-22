import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router'; // Ensure this is from expo-router
import { GoogleSignin } from '@react-native-google-signin/google-signin';

export const formatTime = (time: string | Date): string => {
    // Handle if time is a string
    if (typeof time === 'string') {
        const [hours, minutes] = time.split(':').map(Number);
        const date = new Date();
        date.setHours(hours);
        date.setMinutes(minutes);

        const options: Intl.DateTimeFormatOptions = {
            hour: 'numeric',
            minute: 'numeric',
            hour12: true, // AM/PM format
        };
        return date.toLocaleTimeString([], options);
    }

    // Handle if time is a Date object
    if (time instanceof Date) {
        const options: Intl.DateTimeFormatOptions = {
            hour: 'numeric',
            minute: 'numeric',
            hour12: true, // AM/PM format
        };
        return time.toLocaleTimeString([], options);
    }

    // If neither, return an empty string or a fallback value
    return '';
};

export const formatDate = (date: Date): string => {
    return date.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
    });
};

export const logout = async () => {
    try {
        // Sign out of Google if previously signed in (prevents auto-login next time)
        try {
            const hadPrevious = await GoogleSignin.hasPreviousSignIn();
            if (hadPrevious) {
                await GoogleSignin.revokeAccess().catch(() => { });
                await GoogleSignin.signOut().catch(() => { });
            }
        } catch { }

        // Only remove userProfile
        const keysToRemove = ['access_token', 'refresh_token', 'expiry_time', 'userProfile', 'sessionData'];
        await AsyncStorage.multiRemove(keysToRemove);
        console.log('Logout successful. UserProfile data removed.');

        // Navigate to login screen
        router.push('/login');
    } catch (error) {
        console.error('Error during logout:', error);
    }
};

