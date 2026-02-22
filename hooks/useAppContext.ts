// context/useAppContext.ts
import { useTheme } from '@/context/ThemeContext';
import { useLanguage } from '@/context/LanguageContext';
import { useNotifications } from '@/context/NotificationContext';
import { useOnboarding } from '@/context/OnboardingContext';
import { useUserData } from '@/context/UserContext';
import { useWellness } from '@/context/WellnessContext';
import { useReminders } from '@/context/RemindersContext';
import { useWellnessActivities } from '@/context/WellnessActivitiesContext';

/**
 * Combined hook that provides access to all application contexts
 * Makes it easier to use multiple contexts in a single component
 * 
 * @returns Combined context values and functions from all providers
 */
export const useAppContext = () => {
    // Get values from individual context hooks
    const theme = useTheme();
    const language = useLanguage();
    const notification = useNotifications();
    const onboarding = useOnboarding();
    const userData = useUserData();
    const wellness = useWellness();
    const reminders = useReminders();
    const wellnessActivities = useWellnessActivities();

    // Return a combined object with all context values
    return {
        // Theme context
        theme,

        // Language context
        language,

        // Notification context
        notification,

        // Onboarding context
        onboarding,

        // User data context
        userData,

        // Wellness context
        wellness,

        // Reminders context
        reminders,

        // Wellness Activities context
        wellnessActivities,
    };
};