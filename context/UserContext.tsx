import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, AppStateStatus } from 'react-native';
import axios from '@/utils/api';
import { useUserDataStore } from '@/store/userDataStore';
import { trackConversion, trackRegistration, trackPurchase } from '@/app/utils/analytics';

// Define types for wellness goals
export interface QuestionOption {
    id: number;
    optionText: string;
}

export interface Question {
    id: number;
    questionText: string;
    options: QuestionOption[];
}

export interface Goal {
    id: number;
    title: string;
    questions: Question[];
}

export interface UserAnswer {
    questionId: number;
    selectedOptionIds: number[];
}

export interface SelectedGoal {
    goalId: number;
    title: string;
    answers: UserAnswer[];
}

// Define types for user data
export interface UserMetrics {
    sessionCount: number;
    totalTimeSpent: number; // in seconds
    lastActive: string; // ISO date string
    featureUsage: {
        [feature: string]: number;
    };
    screenViews: {
        [screenName: string]: number;
    };
    errorEncounters: {
        [errorType: string]: number;
    };
    searchPatterns: {
        recentSearches: string[];
        searchCount: number;
    };
    referralSource?: string;
    conversionEvents: {
        [eventName: string]: {
            count: number;
            lastOccurrence: string;
        };
    };
    purchaseEvents?: {
        [currency: string]: {
            count: number;
            lastOccurrence: string;
        };
    };
    registrationEvents?: {
        [method: string]: {
            count: number;
            lastOccurrence: string;
        };
    };
    contentEngagement: {
        [contentId: string]: {
            views: number;
            likes: boolean;
            shares: number;
            timeSpent: number; // in seconds
        };
    };
}

export interface UserPreferences {
    theme: string;
    notifications: boolean;
    language: string;
    contentFilters: string[];
    accessibility: {
        fontSize: 'small' | 'medium' | 'large';
        highContrast: boolean;
        reduceMotion: boolean;
    };
}

export interface UserProfile {
    id?: string;
    username?: string;
    email?: string;
    displayName?: string;
    avatar?: string;
    bio?: string;
    createdAt?: string;
    updatedAt?: string;
    phoneNumber?: string;
    location?: string;
    referralCode?: string;
    profileImageURL?: string;
    firstName?: string;
    lastName?: string;
    dateOfBirth?: string;
    state?: string;
    gender?: string;
    healthDetailDTO?: {
        weight?: string;
        height?: string;
        allergies?: string;
    };
}

export interface OnboardingResponse {
    questionId: string;
    question: string;
    answer: string | string[] | boolean | number;
    answeredAt: string;
    step: number;
}

export interface OnboardingProgress {
    currentStep: number;
    totalSteps: number;
    completedSteps: string[];
    responses: OnboardingResponse[];
    startedAt?: string;
    completedAt?: string;
    percentComplete: number;
}

// New wellness goals section in user data
export interface WellnessGoals {
    selectedGoals: SelectedGoal[];
    lastUpdated: string;
}

export interface UserData {
    profile: UserProfile;
    preferences: UserPreferences;
    metrics: UserMetrics;
    onboarding: OnboardingProgress;
    wellnessGoals: WellnessGoals; // New section
}

// Default values
const defaultUserData: UserData = {
    profile: {},
    preferences: {
        theme: 'system',
        notifications: true,
        language: 'en',
        contentFilters: [],
        accessibility: {
            fontSize: 'medium',
            highContrast: false,
            reduceMotion: false,
        },
    },
    metrics: {
        sessionCount: 0,
        totalTimeSpent: 0,
        lastActive: new Date().toISOString(),
        featureUsage: {},
        screenViews: {},
        errorEncounters: {},
        searchPatterns: {
            recentSearches: [],
            searchCount: 0,
        },
        conversionEvents: {},
        contentEngagement: {},
    },
    onboarding: {
        currentStep: 0,
        totalSteps: 0,
        completedSteps: [],
        responses: [],
        percentComplete: 0,
    },
    wellnessGoals: {
        selectedGoals: [],
        lastUpdated: new Date().toISOString(),
    },
};

// Context type
interface UserDataContextType {
    userData: UserData;
    isLoading: boolean;

    // Original methods
    updateProfile: (profile: Partial<UserProfile>) => Promise<void>;
    updatePreferences: (preferences: Partial<UserPreferences>) => Promise<void>;
    updateAccessibilitySettings: (settings: Partial<UserPreferences['accessibility']>) => Promise<void>;
    trackFeatureUsage: (feature: string) => Promise<void>;
    trackScreenView: (screenName: string) => Promise<void>;
    trackSessionTime: (seconds: number) => Promise<void>;
    trackError: (errorType: string) => Promise<void>;
    trackSearch: (searchTerm: string) => Promise<void>;
    trackReferral: (source: string) => Promise<void>;
    trackConversion: (eventName: string) => Promise<void>;
    trackRegistration: (method: string) => Promise<void>;
    trackPurchase: (value: number, currency: string) => Promise<void>;
    trackContentEngagement: (contentId: string, engagement: {
        viewed?: boolean;
        liked?: boolean;
        shared?: boolean;
        timeSpent?: number;
    }) => Promise<void>;
    resetUserData: () => Promise<void>;

    // Onboarding specific methods
    setOnboardingTotalSteps: (totalSteps: number) => Promise<void>;
    updateOnboardingStep: (step: number) => Promise<void>;
    saveOnboardingResponse: (response: Omit<OnboardingResponse, 'answeredAt'>) => Promise<void>;
    completeOnboardingStep: (stepId: string) => Promise<void>;
    getOnboardingResponses: () => OnboardingResponse[];
    resetOnboarding: () => Promise<void>;
    isOnboardingComplete: () => boolean;

    // New wellness goals methods
    selectGoal: (goal: Goal) => Promise<void>;
    deselectGoal: (goalId: number) => Promise<void>;
    saveGoalAnswer: (goalId: number, questionId: number, optionIds: number[]) => Promise<void>;
    getSelectedGoals: () => SelectedGoal[];
    clearSelectedGoals: () => Promise<void>;
}

// Storage keys
const STORAGE_KEY = 'user-data';
const MAX_RECENT_SEARCHES = 10;

// Create context
const UserDataContext = createContext<UserDataContextType | undefined>(undefined);

// Provider component
export const UserDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [userData, setUserData] = useState<UserData>(defaultUserData);
    const [isLoading, setIsLoading] = useState(true);
    const [sessionStartTime, setSessionStartTime] = useState<number>(Date.now());
    const [currentScreen, setCurrentScreen] = useState<string | null>(null);
    const [screenStartTime, setScreenStartTime] = useState<number>(Date.now());

    // Get Zustand store methods
    const {
        trackFeatureUsage: storeTrackFeatureUsage,
        trackScreenView: storeTrackScreenView,
        trackSessionTime: storeTrackSessionTime,
        trackError: storeTrackError,
        trackSearch: storeTrackSearch,
        trackReferral: storeTrackReferral,
        trackConversion: storeTrackConversion,
        trackContentEngagement: storeTrackContentEngagement,
    } = useUserDataStore();

    // Helper function to persist data
    const persistData = async (data: UserData) => {
        try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch (error) {
            console.error('Failed to persist user data:', error);
        }
    };

    // Load user data from storage on mount
    useEffect(() => {
        const loadUserData = async () => {
            try {
                const storedData = await AsyncStorage.getItem(STORAGE_KEY);
                if (storedData) {
                    setUserData(JSON.parse(storedData));
                } else {
                    // Initialize with first session
                    const initialData = {
                        ...defaultUserData,
                        metrics: {
                            ...defaultUserData.metrics,
                            sessionCount: 1,
                        },
                    };
                    setUserData(initialData);
                    await persistData(initialData);
                }
            } catch (error) {
                console.error('Failed to load user data:', error);
            } finally {
                setIsLoading(false);
            }
        };

        loadUserData();
    }, []);

    // Track app state changes for session tracking
    useEffect(() => {
        if (isLoading) return;

        const handleAppStateChange = (nextAppState: AppStateStatus) => {
            if (nextAppState === 'active') {
                // App has come to the foreground
                setSessionStartTime(Date.now());

                // Update session count
                setUserData(prevData => {
                    const updatedData = {
                        ...prevData,
                        metrics: {
                            ...prevData.metrics,
                            sessionCount: (prevData.metrics?.sessionCount || 0) + 1,
                            lastActive: new Date().toISOString(),
                        },
                    };
                    persistData(updatedData);
                    return updatedData;
                });
            } else if (nextAppState === 'background' || nextAppState === 'inactive') {
                // App is going to the background, track the session time
                const sessionDuration = Math.floor((Date.now() - sessionStartTime) / 1000);
                if (sessionDuration > 0) {
                    storeTrackSessionTime(sessionDuration);
                }

                // If we were tracking a screen view, end it
                if (currentScreen) {
                    const screenDuration = Math.floor((Date.now() - screenStartTime) / 1000);
                    if (screenDuration > 0) {
                        setCurrentScreen(null);
                    }
                }
            }
        };

        // Subscribe to app state changes
        const subscription = AppState.addEventListener('change', handleAppStateChange);

        // Initialize first session
        setUserData(prevData => {
            const updatedData = {
                ...prevData,
                metrics: {
                    ...prevData.metrics,
                    lastActive: new Date().toISOString(),
                },
            };
            persistData(updatedData);
            return updatedData;
        });

        // Cleanup
        return () => {
            subscription.remove();

            // Track the final session duration when component unmounts
            const sessionDuration = Math.floor((Date.now() - sessionStartTime) / 1000);
            if (sessionDuration > 0) {
                storeTrackSessionTime(sessionDuration);
            }
        };
    }, [isLoading, currentScreen, sessionStartTime, screenStartTime]);

    // Wrapper methods that sync with Zustand store
    const trackFeatureUsage = async (feature: string) => {
        await storeTrackFeatureUsage(feature);
        setUserData(prevData => ({
            ...prevData,
            metrics: {
                ...prevData.metrics,
                featureUsage: {
                    ...(prevData.metrics?.featureUsage || {}),
                    [feature]: ((prevData.metrics?.featureUsage?.[feature] || 0) + 1),
                },
            },
        }));
    };

    const trackScreenView = async (screenName: string) => {
        await storeTrackScreenView(screenName);
        setCurrentScreen(screenName);
        setScreenStartTime(Date.now());
        setUserData(prevData => ({
            ...prevData,
            metrics: {
                ...prevData.metrics,
                screenViews: {
                    ...(prevData.metrics?.screenViews || {}),
                    [screenName]: ((prevData.metrics?.screenViews?.[screenName] || 0) + 1),
                },
            },
        }));
    };

    const trackSessionTime = async (seconds: number) => {
        await storeTrackSessionTime(seconds);
        setUserData(prevData => ({
            ...prevData,
            metrics: {
                ...prevData.metrics,
                totalTimeSpent: ((prevData.metrics?.totalTimeSpent || 0) + seconds),
            },
        }));
    };

    const trackError = async (errorType: string) => {
        await storeTrackError(errorType);
        setUserData(prevData => ({
            ...prevData,
            metrics: {
                ...prevData.metrics,
                errorEncounters: {
                    ...(prevData.metrics?.errorEncounters || {}),
                    [errorType]: ((prevData.metrics?.errorEncounters?.[errorType] || 0) + 1),
                },
            },
        }));
    };

    const trackSearch = async (searchTerm: string) => {
        await storeTrackSearch(searchTerm);
        setUserData(prevData => ({
            ...prevData,
            metrics: {
                ...prevData.metrics,
                searchPatterns: {
                    ...(prevData.metrics?.searchPatterns || {}),
                    recentSearches: [
                        searchTerm,
                        ...((prevData.metrics?.searchPatterns?.recentSearches || []).filter(
                            term => term !== searchTerm
                        )),
                    ].slice(0, MAX_RECENT_SEARCHES),
                    searchCount: ((prevData.metrics?.searchPatterns?.searchCount || 0) + 1),
                },
            },
        }));
    };

    const trackReferral = async (source: string) => {
        await storeTrackReferral(source);
        setUserData(prevData => ({
            ...prevData,
            metrics: {
                ...prevData.metrics,
                referralSource: source,
            },
        }));
    };

    const trackConversion = async (eventName: string) => {
        await storeTrackConversion(eventName);
        await trackConversion(eventName); // Firebase Analytics
        setUserData(prevData => ({
            ...prevData,
            metrics: {
                ...prevData.metrics,
                conversionEvents: {
                    ...(prevData.metrics?.conversionEvents || {}),
                    [eventName]: {
                        count: ((prevData.metrics?.conversionEvents?.[eventName]?.count || 0) + 1),
                        lastOccurrence: new Date().toISOString(),
                    },
                },
            },
        }));
    };

    const trackRegistration = async (method: string) => {
        await trackRegistration(method); // Firebase Analytics
        setUserData(prevData => ({
            ...prevData,
            metrics: {
                ...prevData.metrics,
                registrationEvents: {
                    ...(prevData.metrics?.registrationEvents || {}),
                    [method]: {
                        count: ((prevData.metrics?.registrationEvents?.[method]?.count || 0) + 1),
                        lastOccurrence: new Date().toISOString(),
                    },
                },
            },
        }));
    };

    const trackPurchase = async (value: number, currency: string) => {
        await trackPurchase(value, currency); // Firebase Analytics
        setUserData(prevData => ({
            ...prevData,
            metrics: {
                ...prevData.metrics,
                purchaseEvents: {
                    ...(prevData.metrics?.purchaseEvents || {}),
                    [currency]: {
                        count: ((prevData.metrics?.purchaseEvents?.[currency]?.count || 0) + 1),
                        lastOccurrence: new Date().toISOString(),
                    },
                },
            },
        }));
    };

    const trackContentEngagement = async (contentId: string, engagement: any) => {
        await storeTrackContentEngagement(contentId, engagement);
        setUserData(prevData => ({
            ...prevData,
            metrics: {
                ...prevData.metrics,
                contentEngagement: {
                    ...(prevData.metrics?.contentEngagement || {}),
                    [contentId]: {
                        views: engagement.viewed
                            ? ((prevData.metrics?.contentEngagement?.[contentId]?.views || 0) + 1)
                            : (prevData.metrics?.contentEngagement?.[contentId]?.views || 0),
                        likes: engagement.liked ?? (prevData.metrics?.contentEngagement?.[contentId]?.likes ?? false),
                        shares: engagement.shared
                            ? ((prevData.metrics?.contentEngagement?.[contentId]?.shares || 0) + 1)
                            : (prevData.metrics?.contentEngagement?.[contentId]?.shares || 0),
                        timeSpent: engagement.timeSpent
                            ? ((prevData.metrics?.contentEngagement?.[contentId]?.timeSpent || 0) + engagement.timeSpent)
                            : (prevData.metrics?.contentEngagement?.[contentId]?.timeSpent || 0),
                    },
                },
            },
        }));
    };

    const updateProfile = async (profile: Partial<UserProfile>) => {
        setUserData(prevData => ({
            ...prevData,
            profile: {
                ...(prevData.profile || {}),
                ...profile,
                updatedAt: new Date().toISOString(),
            },
        }));
    };

    const updatePreferences = async (preferences: Partial<UserPreferences>) => {
        setUserData(prevData => ({
            ...prevData,
            preferences: {
                ...(prevData.preferences || {}),
                ...preferences,
            },
        }));
    };

    const updateAccessibilitySettings = async (settings: Partial<UserPreferences['accessibility']>) => {
        setUserData(prevData => ({
            ...prevData,
            preferences: {
                ...(prevData.preferences || {}),
                accessibility: {
                    ...(prevData.preferences?.accessibility || {}),
                    ...settings,
                },
            },
        }));
    };

    const resetUserData = async () => {
        setUserData(defaultUserData);
        await persistData(defaultUserData);
    };

    // Onboarding methods
    const setOnboardingTotalSteps = async (totalSteps: number) => {
        setUserData(prevData => ({
            ...prevData,
            onboarding: {
                ...(prevData.onboarding || {}),
                totalSteps,
            },
        }));
    };

    const updateOnboardingStep = async (step: number) => {
        setUserData(prevData => ({
            ...prevData,
            onboarding: {
                ...(prevData.onboarding || {}),
                currentStep: step,
            },
        }));
    };

    const saveOnboardingResponse = async (response: Omit<OnboardingResponse, 'answeredAt'>) => {
        setUserData(prevData => ({
            ...prevData,
            onboarding: {
                ...(prevData.onboarding || {}),
                responses: [...(prevData.onboarding?.responses || []), { ...response, answeredAt: new Date().toISOString() }],
            },
        }));
    };

    const completeOnboardingStep = async (stepId: string) => {
        setUserData(prevData => ({
            ...prevData,
            onboarding: {
                ...(prevData.onboarding || {}),
                completedSteps: [...(prevData.onboarding?.completedSteps || []), stepId],
                percentComplete: ((prevData.onboarding?.completedSteps?.length || 0) / (prevData.onboarding?.totalSteps || 1)) * 100,
            },
        }));
    };

    const getOnboardingResponses = () => {
        return userData.onboarding?.responses || [];
    };

    const resetOnboarding = async () => {
        setUserData(prevData => ({
            ...prevData,
            onboarding: {
                ...(prevData.onboarding || {}),
                currentStep: 0,
                completedSteps: [],
                responses: [],
                percentComplete: 0,
            },
        }));
    };

    const isOnboardingComplete = () => {
        return (userData.onboarding?.currentStep || 0) === (userData.onboarding?.totalSteps || 0);
    };

    // New wellness goals methods

    // Select a goal
    const selectGoal = async (goal: Goal) => {
        try {
            setUserData(prevData => {
                const selectedGoals = prevData.wellnessGoals?.selectedGoals || [];
                const goalExists = selectedGoals.some(
                    selectedGoal => selectedGoal.goalId === goal.id
                );

                if (goalExists) {
                    return prevData;
                }

                const newSelectedGoal: SelectedGoal = {
                    goalId: goal.id,
                    title: goal.title,
                    answers: [],
                };

                const updatedData = {
                    ...prevData,
                    wellnessGoals: {
                        ...(prevData.wellnessGoals || {}),
                        selectedGoals: [...selectedGoals, newSelectedGoal],
                        lastUpdated: new Date().toISOString(),
                    },
                };

                persistData(updatedData);
                return updatedData;
            });
        } catch (error) {
            console.error('Failed to select goal:', error);
        }
    };

    // Deselect a goal
    const deselectGoal = async (goalId: number) => {
        try {
            setUserData(prevData => {
                const selectedGoals = prevData.wellnessGoals?.selectedGoals || [];
                const updatedGoals = selectedGoals.filter(
                    goal => goal.goalId !== goalId
                );

                const updatedData = {
                    ...prevData,
                    wellnessGoals: {
                        ...(prevData.wellnessGoals || {}),
                        selectedGoals: updatedGoals,
                        lastUpdated: new Date().toISOString(),
                    },
                };

                persistData(updatedData);
                return updatedData;
            });
        } catch (error) {
            console.error('Failed to deselect goal:', error);
        }
    };

    // Save answer to a goal's question
    const saveGoalAnswer = async (goalId: number, questionId: number, optionIds: number[]) => {
        try {
            setUserData(prevData => {
                const selectedGoals = prevData.wellnessGoals?.selectedGoals || [];
                const goalIndex = selectedGoals.findIndex(
                    goal => goal.goalId === goalId
                );

                if (goalIndex === -1) {
                    console.error(`Goal with ID ${goalId} not found`);
                    return prevData;
                }

                const updatedSelectedGoals = [...selectedGoals];
                const goalToUpdate = updatedSelectedGoals[goalIndex];
                const answers = goalToUpdate.answers || [];

                const existingAnswerIndex = answers.findIndex(
                    answer => answer.questionId === questionId
                );

                const newAnswer: UserAnswer = {
                    questionId,
                    selectedOptionIds: optionIds,
                };

                if (existingAnswerIndex >= 0) {
                    answers[existingAnswerIndex] = newAnswer;
                } else {
                    answers.push(newAnswer);
                }

                updatedSelectedGoals[goalIndex] = {
                    ...goalToUpdate,
                    answers,
                };

                const updatedData = {
                    ...prevData,
                    wellnessGoals: {
                        ...(prevData.wellnessGoals || {}),
                        selectedGoals: updatedSelectedGoals,
                        lastUpdated: new Date().toISOString(),
                    },
                };

                persistData(updatedData);
                return updatedData;
            });
        } catch (error) {
            console.error('Failed to save goal answer:', error);
        }
    };

    // Get all selected goals
    const getSelectedGoals = () => {
        return userData.wellnessGoals?.selectedGoals || [];
    };

    // Clear all selected goals
    const clearSelectedGoals = async () => {
        try {
            setUserData(prevData => {
                const updatedData = {
                    ...prevData,
                    wellnessGoals: {
                        ...(prevData.wellnessGoals || {}),
                        selectedGoals: [],
                        lastUpdated: new Date().toISOString(),
                    },
                };

                persistData(updatedData);
                return updatedData;
            });
        } catch (error) {
            console.error('Failed to clear selected goals:', error);
        }
    };

    return (
        <UserDataContext.Provider
            value={{
                userData,
                isLoading,
                // Original methods
                updateProfile,
                updatePreferences,
                updateAccessibilitySettings,
                trackFeatureUsage,
                trackScreenView,
                trackSessionTime,
                trackError,
                trackSearch,
                trackReferral,
                trackConversion,
                trackRegistration,
                trackPurchase,
                trackContentEngagement,
                resetUserData,
                // Onboarding methods
                setOnboardingTotalSteps,
                updateOnboardingStep,
                saveOnboardingResponse,
                completeOnboardingStep,
                getOnboardingResponses,
                resetOnboarding,
                isOnboardingComplete,
                // New wellness goals methods
                selectGoal,
                deselectGoal,
                saveGoalAnswer,
                getSelectedGoals,
                clearSelectedGoals,
            }}
        >
            {children}
        </UserDataContext.Provider>
    );
};
// Hook for fetching and updating user data
export const useFetchUserData = () => {
    const { updateProfile } = useUserData();

    const fetchAndUpdateUserData = async (userId: string) => {
        try {
            // Get the API instance and make request
            const response = await axios.get(`/Customer/GetProfile`);

            if (!response?.data?.data) {
                throw new Error('Invalid response format from profile API');
            }

            const userData = response.data.data;

            // Update the user context with fetched data
            await updateProfile({
                email: userData.email,
                username: userData.username,
                phoneNumber: userData.phoneNumber,
                location: userData.address,
                state: userData.state,
                gender: userData.gender,
                avatar: userData.profileImage,
                referralCode: userData.referralCode,
                updatedAt: new Date().toISOString(),
                firstName: userData.firstName,
                lastName: userData.lastName,
                dateOfBirth: userData.dateOfBirth,
                createdAt: userData.createdAt,
                healthDetailDTO: userData.healthDetailDTO,
            });

            return userData;

        } catch (error) {
            console.error('Error fetching user data:', error);
            throw error;
        }
    };

    return {
        fetchAndUpdateUserData
    };
};

// Custom hook to use the context
export const useUserData = () => {
    const context = useContext(UserDataContext);
    if (context === undefined) {
        throw new Error('useUserData must be used within a UserDataProvider');
    }
    return context;
};