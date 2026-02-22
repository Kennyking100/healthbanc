// context/AppProvider.tsx
import React, { ReactNode } from 'react';
import { ThemeProvider } from '@/context/ThemeContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { NotificationProvider } from '@/context/NotificationContext';
import { OnboardingProvider } from '@/context/OnboardingContext';
import { WellnessProvider } from '@/context/WellnessContext';
import { RemindersProvider } from '@/context/RemindersContext';
import { WellnessActivitiesProvider } from './WellnessActivitiesContext';
import { PaystackProvider } from 'react-native-paystack-webview';
import { LogtailProvider } from './LogtailProvider';
import { UserDataProvider } from './UserContext';

// Export the combined hook here for easy imports
export { useAppContext } from '@/hooks/useAppContext';

interface AppProviderProps {
    children: ReactNode;
    isFirstTimeUser: boolean | null;
}

/**
 * Central context provider that combines all application contexts
 * Makes it easy to add new context providers in the future
 */
export const AppProvider: React.FC<AppProviderProps> = ({
    children,
    isFirstTimeUser
}) => {
    // Define the order of providers here (from outside to inside)
    // Note: Order matters if contexts depend on each other
    const defaultUserData = {
        metrics: {
            sessionCount: 0,  // Initialize with 0
            // ... other metrics
        }
    };

    return (
        <LogtailProvider>
            <ThemeProvider>
                <LanguageProvider>
                    <NotificationProvider>
                        <WellnessProvider>
                            <RemindersProvider>
                                <WellnessActivitiesProvider>
                                    <PaystackProvider
                                        publicKey="pk_test_9e828577545b7eaef613933c44b58cd409122d51"
                                    >
                                        <UserDataProvider>
                                            <OnboardingProvider isFirstTimeUser={isFirstTimeUser}>
                                                {children}
                                            </OnboardingProvider>
                                        </UserDataProvider>
                                    </PaystackProvider>
                                </WellnessActivitiesProvider>
                            </RemindersProvider>
                        </WellnessProvider>
                    </NotificationProvider>
                </LanguageProvider>
            </ThemeProvider>
        </LogtailProvider>
    );
};