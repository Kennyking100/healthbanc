import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Storage keys
const WELLNESS_ACTIVITIES_KEY = 'wellness_activities_data';
const USER_WELLNESS_SELECTIONS_KEY = 'user_wellness_selections';
export interface WellnessActivity {
    id: number;
    imgUrl: string;
    name: string;
}

export interface UserWellnessActivities {
    selectedActivities: number[]; // Store IDs of selected activities
    favorites: number[]; // Store IDs of favorite activities
    lastUpdated: string; // ISO date string
}
// Predefined activities data
const DEFAULT_ACTIVITIES: WellnessActivity[] = [
];

// Default user selections
const DEFAULT_USER_SELECTIONS: UserWellnessActivities = {
    selectedActivities: [],
    favorites: [],
    lastUpdated: new Date().toISOString()
};

// Context interface
interface WellnessActivitiesContextType {
    activities: WellnessActivity[];
    selectedActivities: WellnessActivity[];
    favoriteActivities: WellnessActivity[];
    isLoading: boolean;

    // Actions
    selectActivity: (activityId: number) => Promise<void>;
    unselectActivity: (activityId: number) => Promise<void>;
    toggleActivitySelection: (activityId: number) => Promise<void>;
    toggleFavorite: (activityId: number) => Promise<void>;
    getActivityById: (id: number) => WellnessActivity | undefined;
    resetSelections: () => Promise<void>;

    // Selection state helpers
    isActivitySelected: (activityId: number) => boolean;
    isActivityFavorite: (activityId: number) => boolean;
}

// Create context
const WellnessActivitiesContext = createContext<WellnessActivitiesContextType | undefined>(undefined);

// Provider props
interface WellnessActivitiesProviderProps {
    children: ReactNode;
}

export const WellnessActivitiesProvider: React.FC<WellnessActivitiesProviderProps> = ({ children }) => {
    const [activities, setActivities] = useState<WellnessActivity[]>(DEFAULT_ACTIVITIES);
    const [userSelections, setUserSelections] = useState<UserWellnessActivities>(DEFAULT_USER_SELECTIONS);
    const [isLoading, setIsLoading] = useState<boolean>(true);

    // Load data on mount
    useEffect(() => {
        const loadData = async () => {
            try {
                setIsLoading(true);

                // Load activities (with fallback to defaults)
                const storedActivitiesData = await AsyncStorage.getItem(WELLNESS_ACTIVITIES_KEY);
                if (storedActivitiesData) {
                    setActivities(JSON.parse(storedActivitiesData));
                } else {
                    // Initialize with defaults and save them
                    await AsyncStorage.setItem(WELLNESS_ACTIVITIES_KEY, JSON.stringify(DEFAULT_ACTIVITIES));
                }

                // Load user selections (with fallback to defaults)
                const storedUserSelectionsData = await AsyncStorage.getItem(USER_WELLNESS_SELECTIONS_KEY);
                if (storedUserSelectionsData) {
                    setUserSelections(JSON.parse(storedUserSelectionsData));
                } else {
                    // Initialize with defaults and save them
                    await AsyncStorage.setItem(USER_WELLNESS_SELECTIONS_KEY, JSON.stringify(DEFAULT_USER_SELECTIONS));
                }
            } catch (error) {
                console.error('❌ Failed to load wellness activities data:', error);
            } finally {
                setIsLoading(false);
            }
        };

        loadData();
    }, []);

    // Save user selections to storage
    const saveUserSelections = async (newSelections: UserWellnessActivities) => {
        try {
            const updatedSelections = {
                ...newSelections,
                lastUpdated: new Date().toISOString()
            };

            await AsyncStorage.setItem(USER_WELLNESS_SELECTIONS_KEY, JSON.stringify(updatedSelections));
            setUserSelections(updatedSelections);
        } catch (error) {
            console.error('❌ Failed to save user wellness selections:', error);
        }
    };

    // Derived data
    const selectedActivities = activities.filter(activity =>
        userSelections.selectedActivities.includes(activity.id)
    );

    const favoriteActivities = activities.filter(activity =>
        userSelections.favorites.includes(activity.id)
    );

    // Helper functions
    const isActivitySelected = (activityId: number): boolean =>
        userSelections.selectedActivities.includes(activityId);

    const isActivityFavorite = (activityId: number): boolean =>
        userSelections.favorites.includes(activityId);

    const getActivityById = (id: number): WellnessActivity | undefined =>
        activities.find(activity => activity.id === id);

    // Action handlers
    const selectActivity = async (activityId: number): Promise<void> => {
        if (!isActivitySelected(activityId)) {
            const newSelections = {
                ...userSelections,
                selectedActivities: [...userSelections.selectedActivities, activityId]
            };
            await saveUserSelections(newSelections);
        }
    };

    const unselectActivity = async (activityId: number): Promise<void> => {
        if (isActivitySelected(activityId)) {
            const newSelections = {
                ...userSelections,
                selectedActivities: userSelections.selectedActivities.filter(id => id !== activityId)
            };
            await saveUserSelections(newSelections);
        }
    };

    const toggleActivitySelection = async (activityId: number): Promise<void> => {
        if (isActivitySelected(activityId)) {
            await unselectActivity(activityId);
        } else {
            await selectActivity(activityId);
        }
    };

    const toggleFavorite = async (activityId: number): Promise<void> => {
        const newFavorites = isActivityFavorite(activityId)
            ? userSelections.favorites.filter(id => id !== activityId)
            : [...userSelections.favorites, activityId];

        const newSelections = {
            ...userSelections,
            favorites: newFavorites
        };

        await saveUserSelections(newSelections);
    };

    const resetSelections = async (): Promise<void> => {
        await saveUserSelections(DEFAULT_USER_SELECTIONS);
    };

    const contextValue: WellnessActivitiesContextType = {
        activities,
        selectedActivities,
        favoriteActivities,
        isLoading,
        selectActivity,
        unselectActivity,
        toggleActivitySelection,
        toggleFavorite,
        getActivityById,
        resetSelections,
        isActivitySelected,
        isActivityFavorite
    };

    return (
        <WellnessActivitiesContext.Provider value={contextValue}>
            {children}
        </WellnessActivitiesContext.Provider>
    );
};
// Custom hook
export const useWellnessActivities = (): WellnessActivitiesContextType => {
    const context = useContext(WellnessActivitiesContext);

    if (context === undefined) {
        throw new Error('useWellnessActivities must be used within a WellnessActivitiesProvider');
    }

    return context;
};