// hooks/useAutoRefresh.ts
import { useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTokenRefresh } from '@/hooks/useAuths';
import { AppState, AppStateStatus } from 'react-native';

const REFRESH_THRESHOLD = 30 * 1000; // 30 seconds

export const useAutoRefresh = () => {
    const isRefreshingRef = useRef(false);
    const refreshTokenMutationFn = useTokenRefresh().mutateAsync;

    const checkAndRefreshToken = async () => {
        if (isRefreshingRef.current) return;

        try {
            const [token, expiryStr] = await AsyncStorage.multiGet(['access_token', 'expiry_time']);

            const accessToken = token[1];
            const expiry = expiryStr[1] ? parseInt(expiryStr[1]) : NaN;

            if (!accessToken || !expiryStr[1] || isNaN(expiry)) {
                // Not logged in or bad data — skip refresh
                return;
            }

            const now = Date.now();

            if (now >= expiry - REFRESH_THRESHOLD) {
                isRefreshingRef.current = true;
                console.log('🔄 Refreshing token (about to expire)...', new Date(expiry).toISOString());

                await refreshTokenMutationFn();
            }
        } catch (err) {
            console.error('Auto-refresh failed:', err);
            // Optional: logout or navigate to login here
        } finally {
            isRefreshingRef.current = false;
        }
    };

    // Base interval to check token refresh
    useEffect(() => {
        const interval = setInterval(checkAndRefreshToken, 15000); // every 15s
        return () => clearInterval(interval);
    }, [refreshTokenMutationFn]);

    // React Native: pause when app is in background
    useEffect(() => {
        let interval: NodeJS.Timeout | null = null;
        let currentState = AppState.currentState;

        const start = () => {
            if (!interval) {
                interval = setInterval(checkAndRefreshToken, 15000);
            }
        };

        const stop = () => {
            if (interval) {
                clearInterval(interval);
                interval = null;
            }
        };

        const handleAppStateChange = (nextState: AppStateStatus) => {
            if (currentState.match(/inactive|background/) && nextState === 'active') {
                start();
            } else if (nextState === 'background') {
                stop();
            }
            currentState = nextState;
        };

        const subscription = AppState.addEventListener('change', handleAppStateChange);
        start();

        return () => {
            stop();
            subscription.remove();
        };
    }, []);
};
