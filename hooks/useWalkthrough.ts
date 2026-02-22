import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const WALKTHROUGH_KEY = 'app_walkthrough_completed4';

export const useWalkthrough = () => {
    const [showWalkthrough, setShowWalkthrough] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        checkWalkthroughStatus();
    }, []);

    const checkWalkthroughStatus = async () => {
        try {
            const completed = await AsyncStorage.getItem(WALKTHROUGH_KEY);
            setShowWalkthrough(!completed);
        } catch (error) {
            console.error('Error checking walkthrough status:', error);
            setShowWalkthrough(true); // Show walkthrough if there's an error
        } finally {
            setIsLoading(false);
        }
    };

    const completeWalkthrough = async () => {
        try {
            await AsyncStorage.setItem(WALKTHROUGH_KEY, 'true');
            setShowWalkthrough(false);
        } catch (error) {
            console.error('Error completing walkthrough:', error);
        }
    };

    const skipWalkthrough = async () => {
        try {
            await AsyncStorage.setItem(WALKTHROUGH_KEY, 'true');
            setShowWalkthrough(false);
        } catch (error) {
            console.error('Error skipping walkthrough:', error);
        }
    };

    const resetWalkthrough = async () => {
        try {
            await AsyncStorage.removeItem(WALKTHROUGH_KEY);
            setShowWalkthrough(true);
        } catch (error) {
            console.error('Error resetting walkthrough:', error);
        }
    };

    return {
        showWalkthrough,
        isLoading,
        completeWalkthrough,
        skipWalkthrough,
        resetWalkthrough,
    };
};
