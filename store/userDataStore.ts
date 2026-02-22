import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, AppStateStatus } from 'react-native';
import axios from '@/utils/api';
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

// Define types for wellness interests
export interface WellnessInterest {
    id: number;
    interestText: string;
}

// Define types for profession selection
export interface Profession {
    id: number;
    name: string;
}

// Addition from WellnessContext
export interface QuestionAnswer {
    goalId: number;
    questionId: number;
    optionId: number;
}

// Addition from WellnessContext
export interface LifestyleAnswer {
    questionText: string;
    questionId: number;
    optionId: number;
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
    fullName?: string;
    dob?: string;
    customerID?: string;
    points?: number;
    firstName?: string;
    lastName?: string;
    gender?: string;
    state?: string;
    address?: string;
    referralCode?: string;
    healthDetailDTO?: {
        weight?: string;
        height?: string;
        allergies?: string;
    };
    deliveryAddress?: string;
    isGoogleUser?: boolean;
}

// Enhanced onboarding responses to handle different types of questions
export type OnboardingQuestionType = 'goals' | 'goal-questions' | 'interests' | 'profession' | 'questions-options';

export interface OnboardingResponse {
    questionId: string;
    question: string;
    answer: string | string[] | boolean | number | number[] | Partial<Goal>[] | WellnessInterest[] | Profession | UserAnswer[];
    answeredAt: string;
    step: number;
    type: OnboardingQuestionType;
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

// Wellness goals section in user data
// export interface WellnessGoals {
//     selectedGoals: SelectedGoal[];
//     lastUpdated: string;
// }
export interface WellnessGoals {
    selectedGoals: SelectedGoal[];
    lastUpdated: string;
    // Addition from WellnessContext
    questionAnswers: QuestionAnswer[];
    wellnessInterest: WellnessInterest[];
    lifestyleAnswers: LifestyleAnswer[];
}
// User interests section
export interface UserInterests {
    selectedInterests: WellnessInterest[];
    lastUpdated: string;
}

// User profession
export interface UserProfession {
    selectedProfession: Profession | null;
    lastUpdated: string;
}

export interface UserData {
    profile: UserProfile | null;
    preferences: UserPreferences;
    metrics: UserMetrics;
    onboarding: OnboardingProgress;
    wellnessGoals: WellnessGoals;
    userInterests: UserInterests;
    userProfession: UserProfession;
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
    userInterests: {
        selectedInterests: [],
        lastUpdated: new Date().toISOString(),
    },
    userProfession: {
        selectedProfession: null,
        lastUpdated: new Date().toISOString(),
    },
};

// Constants
const STORAGE_KEY = 'user-data';
const MAX_RECENT_SEARCHES = 10;

// Store types
interface UserDataStore extends UserData {
    profile: UserProfile | null;
    isLoading: boolean;
    setIsLoading: (isLoading: boolean) => void;
    sessionStartTime: number;
    currentScreen: string | null;
    screenStartTime: number;
    updateProfile: (profile: Partial<UserProfile>) => void;
    clearProfile: () => void;

    // Preferences methods
    updatePreferences: (preferences: Partial<UserPreferences>) => void;
    updateAccessibilitySettings: (settings: Partial<UserPreferences['accessibility']>) => void;

    // Metrics methods
    trackFeatureUsage: (feature: string) => void;
    trackScreenView: (screenName: string) => void;
    trackSessionTime: (seconds: number) => void;
    trackError: (errorType: string) => void;
    trackSearch: (searchTerm: string) => void;
    trackReferral: (source: string) => void;
    trackConversion: (eventName: string) => void;
    trackContentEngagement: (contentId: string, engagement: {
        viewed?: boolean;
        liked?: boolean;
        shared?: boolean;
        timeSpent?: number;
    }) => void;

    // Onboarding methods
    setOnboardingTotalSteps: (totalSteps: number) => void;
    updateOnboardingStep: (step: number) => void;
    saveOnboardingResponse: (response: Omit<OnboardingResponse, 'answeredAt'>) => void;
    completeOnboardingStep: (stepId: string) => void;
    getOnboardingResponses: () => OnboardingResponse[];
    resetOnboarding: () => void;
    isOnboardingComplete: () => boolean;

    // Step-specific onboarding methods
    saveGoalSelections: (selectedGoals: Goal[]) => void;
    saveGoalQuestionAnswers: (goalId: number, answers: UserAnswer[]) => void;
    saveWellnessInterests: (interests: WellnessInterest[]) => void;
    saveProfession: (profession: Profession) => void;
    saveQuestionsAnswers: (answers: UserAnswer[]) => void;

    // Wellness goals methods
    selectGoal: (goal: Goal) => void;
    deselectGoal: (goalId: number) => void;
    saveGoalAnswer: (goalId: number, questionId: number, optionIds: number[]) => void;
    getSelectedGoals: () => SelectedGoal[];
    clearSelectedGoals: () => void;

    // User interests methods
    selectInterest: (interest: WellnessInterest) => void;
    deselectInterest: (interestId: number) => void;
    getSelectedInterests: () => WellnessInterest[];
    clearSelectedInterests: () => void;

    // User profession methods
    setProfession: (profession: Profession) => void;
    getSelectedProfession: () => Profession | null;
    clearSelectedProfession: () => void;

    // Reset method
    resetUserData: () => void;

    // App state management
    initializeAppStateListeners: () => () => void;
}

// Create store
export const useUserDataStore = create<UserDataStore>()(
    persist(
        (set, get) => ({
            // Initial state with default user data
            ...defaultUserData,

            profile: null,
            isLoading: true,
            setIsLoading: (isLoading) => set({ isLoading }),
            sessionStartTime: Date.now(),
            currentScreen: null,
            screenStartTime: Date.now(),

            // Profile methods
            updateProfile: (profile) => set((state) => ({
                profile: {
                    ...state.profile,
                    ...profile,
                    updatedAt: new Date().toISOString(),
                }
            })),

            // Preferences methods
            updatePreferences: (preferences) => set((state) => ({
                preferences: {
                    ...state.preferences,
                    ...preferences,
                }
            })),

            updateAccessibilitySettings: (settings) => set((state) => ({
                preferences: {
                    ...state.preferences,
                    accessibility: {
                        ...state.preferences.accessibility,
                        ...settings,
                    }
                }
            })),

            // Metrics methods
            trackFeatureUsage: (feature) => set((state) => {
                const currentCount = state.metrics.featureUsage[feature] || 0;
                return {
                    metrics: {
                        ...state.metrics,
                        featureUsage: {
                            ...state.metrics.featureUsage,
                            [feature]: currentCount + 1,
                        },
                        lastActive: new Date().toISOString(),
                    }
                };
            }),

            trackScreenView: (screenName) => set((state) => {
                // End previous screen tracking if exists
                if (state.currentScreen) {
                    const screenDuration = Math.floor((Date.now() - state.screenStartTime) / 1000);
                    // You might want to track screen duration here separately
                }

                const currentCount = state.metrics.screenViews[screenName] || 0;
                return {
                    currentScreen: screenName,
                    screenStartTime: Date.now(),
                    metrics: {
                        ...state.metrics,
                        screenViews: {
                            ...state.metrics.screenViews,
                            [screenName]: currentCount + 1,
                        },
                        lastActive: new Date().toISOString(),
                    }
                };
            }),

            trackSessionTime: (seconds) => set((state) => ({
                metrics: {
                    ...state.metrics,
                    totalTimeSpent: state.metrics.totalTimeSpent + seconds,
                    lastActive: new Date().toISOString(),
                }
            })),

            trackError: (errorType) => set((state) => {
                const currentCount = state.metrics.errorEncounters[errorType] || 0;
                return {
                    metrics: {
                        ...state.metrics,
                        errorEncounters: {
                            ...state.metrics.errorEncounters,
                            [errorType]: currentCount + 1,
                        }
                    }
                };
            }),

            trackSearch: (searchTerm) => set((state) => {
                // Add search to recent searches but avoid duplicates
                const existingSearches = state.metrics.searchPatterns.recentSearches;
                const newSearches = [
                    searchTerm,
                    ...existingSearches.filter(term => term !== searchTerm),
                ].slice(0, MAX_RECENT_SEARCHES);

                return {
                    metrics: {
                        ...state.metrics,
                        searchPatterns: {
                            recentSearches: newSearches,
                            searchCount: state.metrics.searchPatterns.searchCount + 1,
                        }
                    }
                };
            }),

            trackReferral: (source) => set((state) => ({
                metrics: {
                    ...state.metrics,
                    referralSource: source,
                }
            })),

            trackConversion: (eventName) => set((state) => {
                const currentEvent = state.metrics.conversionEvents[eventName] || {
                    count: 0,
                    lastOccurrence: '',
                };

                return {
                    metrics: {
                        ...state.metrics,
                        conversionEvents: {
                            ...state.metrics.conversionEvents,
                            [eventName]: {
                                count: currentEvent.count + 1,
                                lastOccurrence: new Date().toISOString(),
                            }
                        }
                    }
                };
            }),

            trackContentEngagement: (contentId, engagement) => set((state) => {
                const currentEngagement = state.metrics.contentEngagement[contentId] || {
                    views: 0,
                    likes: false,
                    shares: 0,
                    timeSpent: 0,
                };

                return {
                    metrics: {
                        ...state.metrics,
                        contentEngagement: {
                            ...state.metrics.contentEngagement,
                            [contentId]: {
                                views: engagement.viewed
                                    ? currentEngagement.views + 1
                                    : currentEngagement.views,
                                likes: engagement.liked !== undefined
                                    ? engagement.liked
                                    : currentEngagement.likes,
                                shares: engagement.shared
                                    ? currentEngagement.shares + 1
                                    : currentEngagement.shares,
                                timeSpent: engagement.timeSpent
                                    ? currentEngagement.timeSpent + engagement.timeSpent
                                    : currentEngagement.timeSpent,
                            }
                        }
                    }
                };
            }),

            // Onboarding methods
            setOnboardingTotalSteps: (totalSteps) => set((state) => ({
                onboarding: {
                    ...state.onboarding,
                    totalSteps,
                    startedAt: state.onboarding.startedAt || new Date().toISOString(),
                }
            })),

            updateOnboardingStep: (step) => set((state) => {
                const percentComplete = state.onboarding.totalSteps > 0
                    ? Math.round((step / state.onboarding.totalSteps) * 100)
                    : 0;

                return {
                    onboarding: {
                        ...state.onboarding,
                        currentStep: step,
                        percentComplete,
                    }
                };
            }),

            saveOnboardingResponse: (response) => set((state) => {
                const answeredAt = new Date().toISOString();
                const fullResponse = {
                    ...response,
                    answeredAt,
                };

                // Check if we're updating an existing response
                const existingIndex = state.onboarding.responses.findIndex(
                    r => r.questionId === response.questionId && r.step === response.step
                );

                let updatedResponses;
                if (existingIndex >= 0) {
                    // Update existing response
                    updatedResponses = [...state.onboarding.responses];
                    updatedResponses[existingIndex] = fullResponse;
                } else {
                    // Add new response
                    updatedResponses = [...state.onboarding.responses, fullResponse];
                }

                return {
                    onboarding: {
                        ...state.onboarding,
                        responses: updatedResponses,
                    }
                };
            }),

            // Step-specific onboarding methods
            saveGoalSelections: (selectedGoals) => {
                const { selectGoal, clearSelectedGoals } = get();

                // Clear previously selected goals
                clearSelectedGoals();

                // Set new goals
                selectedGoals.forEach(goal => {
                    selectGoal(goal);
                });

                // Save the response in onboarding progress
                const response: Omit<OnboardingResponse, 'answeredAt'> = {
                    questionId: 'goals-selection',
                    question: 'Select your wellness goals',
                    answer: selectedGoals.map(goal => ({ id: goal.id, title: goal.title })),
                    step: 1,
                    type: 'goals'
                };

                get().saveOnboardingResponse(response);
                get().completeOnboardingStep('step-1');
            },

            saveGoalQuestionAnswers: (goalId: number, answers: UserAnswer[]) => {
                const { saveGoalAnswer } = get();

                // Save each answer separately
                answers.forEach(answer => {
                    saveGoalAnswer(goalId, answer.questionId, answer.selectedOptionIds);
                });

                // Get the goal title from the store
                const goalTitle = get().wellnessGoals.selectedGoals.find(g => g.goalId === goalId)?.title || '';

                // Save this in onboarding progress
                const response: Omit<OnboardingResponse, 'answeredAt'> = {
                    questionId: `goal-${goalId}-answers`,
                    question: `Answers for goal: ${goalTitle}`,
                    answer: answers,
                    step: 2,
                    type: 'goal-questions'
                };

                get().saveOnboardingResponse(response);
                get().completeOnboardingStep('step-2');
            },

            saveWellnessInterests: (interests: WellnessInterest[]) => {
                const { clearSelectedInterests } = get();

                // Clear previous interests
                clearSelectedInterests();

                // Save new interests
                set((state) => ({
                    userInterests: {
                        selectedInterests: interests,
                        lastUpdated: new Date().toISOString(),
                    }
                }));

                // Save in onboarding progress
                const response: Omit<OnboardingResponse, 'answeredAt'> = {
                    questionId: 'wellness-interests',
                    question: 'Select your wellness interests',
                    answer: interests,
                    step: 3,
                    type: 'interests'
                };

                get().saveOnboardingResponse(response);
                get().completeOnboardingStep('step-3');
            },

            saveProfession: (profession: Profession) => {
                const { setProfession } = get();

                // Set the profession
                setProfession(profession);

                // Save in onboarding progress
                const response: Omit<OnboardingResponse, 'answeredAt'> = {
                    questionId: 'profession',
                    question: 'Select your profession',
                    answer: profession,
                    step: 4,
                    type: 'profession'
                };

                get().saveOnboardingResponse(response);
                // We don't complete the step yet as there are more questions in step 4
            },

            saveQuestionsAnswers: (answers: UserAnswer[]) => {
                // Save in onboarding progress
                const response: Omit<OnboardingResponse, 'answeredAt'> = {
                    questionId: 'additional-questions',
                    question: 'Additional profile questions',
                    answer: answers,
                    step: 4,
                    type: 'questions-options'
                };

                get().saveOnboardingResponse(response);
                get().completeOnboardingStep('step-4');
            },

            completeOnboardingStep: (stepId) => set((state) => {
                // Check if step is already completed
                if (state.onboarding.completedSteps.includes(stepId)) {
                    return state;
                }

                const updatedSteps = [...state.onboarding.completedSteps, stepId];
                const percentComplete = state.onboarding.totalSteps > 0
                    ? Math.round((updatedSteps.length / state.onboarding.totalSteps) * 100)
                    : 0;

                // If all steps are completed, mark onboarding as complete
                const isComplete = percentComplete >= 100;

                return {
                    onboarding: {
                        ...state.onboarding,
                        completedSteps: updatedSteps,
                        percentComplete,
                        completedAt: isComplete ? new Date().toISOString() : state.onboarding.completedAt,
                    }
                };
            }),

            getOnboardingResponses: () => {
                return get().onboarding.responses;
            },

            resetOnboarding: () => set((state) => ({
                onboarding: {
                    ...defaultUserData.onboarding,
                    totalSteps: state.onboarding.totalSteps, // Keep total steps
                    startedAt: new Date().toISOString(),
                }
            })),

            isOnboardingComplete: () => {
                const { onboarding } = get();
                return onboarding.percentComplete >= 100;
            },

            // Wellness goals methods
            selectGoal: (goal) => set((state) => {
                // Check if goal is already selected
                const goalExists = state.wellnessGoals.selectedGoals.some(
                    selectedGoal => selectedGoal.goalId === goal.id
                );

                if (goalExists) {
                    return state; // Goal already exists, no change needed
                }

                // Add new goal
                const newSelectedGoal: SelectedGoal = {
                    goalId: goal.id,
                    title: goal.title,
                    answers: [],
                };

                return {
                    wellnessGoals: {
                        ...state.wellnessGoals,
                        selectedGoals: [...state.wellnessGoals.selectedGoals, newSelectedGoal],
                        lastUpdated: new Date().toISOString(),
                    }
                };
            }),

            deselectGoal: (goalId) => set((state) => {
                const updatedGoals = state.wellnessGoals.selectedGoals.filter(
                    goal => goal.goalId !== goalId
                );

                return {
                    wellnessGoals: {
                        ...state.wellnessGoals,
                        selectedGoals: updatedGoals,
                        lastUpdated: new Date().toISOString(),
                    }
                };
            }),

            saveGoalAnswer: (goalId, questionId, optionIds) => set((state) => {
                // Find the goal index
                const goalIndex = state.wellnessGoals.selectedGoals.findIndex(
                    goal => goal.goalId === goalId
                );

                if (goalIndex === -1) {
                    console.error(`Goal with ID ${goalId} not found`);
                    return state;
                }

                // Create a copy of the selected goals array
                const updatedSelectedGoals = [...state.wellnessGoals.selectedGoals];
                const goalToUpdate = updatedSelectedGoals[goalIndex];

                // Find if there's an existing answer for this question
                const existingAnswerIndex = goalToUpdate.answers.findIndex(
                    answer => answer.questionId === questionId
                );

                // Create the updated answers array
                let updatedAnswers = [...goalToUpdate.answers];

                const newAnswer: UserAnswer = {
                    questionId,
                    selectedOptionIds: optionIds,
                };

                if (existingAnswerIndex >= 0) {
                    // Update existing answer
                    updatedAnswers[existingAnswerIndex] = newAnswer;
                } else {
                    // Add new answer
                    updatedAnswers.push(newAnswer);
                }

                // Update the goal with new answers
                updatedSelectedGoals[goalIndex] = {
                    ...goalToUpdate,
                    answers: updatedAnswers,
                };

                return {
                    wellnessGoals: {
                        ...state.wellnessGoals,
                        selectedGoals: updatedSelectedGoals,
                        lastUpdated: new Date().toISOString(),
                    }
                };
            }),

            getSelectedGoals: () => {
                return get().wellnessGoals.selectedGoals;
            },

            clearSelectedGoals: () => set({
                wellnessGoals: {
                    selectedGoals: [],
                    lastUpdated: new Date().toISOString(),
                }
            }),

            // User interests methods
            selectInterest: (interest) => set((state) => {
                // Check if interest is already selected
                const interestExists = state.userInterests.selectedInterests.some(
                    selectedInterest => selectedInterest.id === interest.id
                );

                if (interestExists) {
                    return state; // Interest already exists, no change needed
                }

                return {
                    userInterests: {
                        ...state.userInterests,
                        selectedInterests: [...state.userInterests.selectedInterests, interest],
                        lastUpdated: new Date().toISOString(),
                    }
                };
            }),

            deselectInterest: (interestId) => set((state) => {
                const updatedInterests = state.userInterests.selectedInterests.filter(
                    interest => interest.id !== interestId
                );

                return {
                    userInterests: {
                        ...state.userInterests,
                        selectedInterests: updatedInterests,
                        lastUpdated: new Date().toISOString(),
                    }
                };
            }),

            getSelectedInterests: () => {
                return get().userInterests.selectedInterests;
            },

            clearSelectedInterests: () => set({
                userInterests: {
                    selectedInterests: [],
                    lastUpdated: new Date().toISOString(),
                }
            }),

            // User profession methods
            setProfession: (profession) => set({
                userProfession: {
                    selectedProfession: profession,
                    lastUpdated: new Date().toISOString(),
                }
            }),

            getSelectedProfession: () => {
                return get().userProfession.selectedProfession;
            },

            clearSelectedProfession: () => set({
                userProfession: {
                    selectedProfession: null,
                    lastUpdated: new Date().toISOString(),
                }
            }),

            // Reset user data
            resetUserData: () => set({
                ...defaultUserData,
                isLoading: false,
                sessionStartTime: Date.now(),
                currentScreen: null,
                screenStartTime: Date.now(),
            }),

            // App state management
            initializeAppStateListeners: () => {
                // Initialize first session
                set(state => ({
                    metrics: {
                        ...state.metrics,
                        sessionCount: state.metrics.sessionCount + 1,
                        lastActive: new Date().toISOString(),
                    }
                }));

                // Handle app state changes
                const handleAppStateChange = (nextAppState: AppStateStatus) => {
                    const store = get();

                    if (nextAppState === 'active') {
                        // App has come to the foreground
                        set({
                            sessionStartTime: Date.now(),
                            metrics: {
                                ...store.metrics,
                                sessionCount: store.metrics.sessionCount + 1,
                                lastActive: new Date().toISOString(),
                            }
                        });
                    } else if (nextAppState === 'background' || nextAppState === 'inactive') {
                        // App is going to the background, track the session time
                        const sessionDuration = Math.floor((Date.now() - store.sessionStartTime) / 1000);
                        if (sessionDuration > 0) {
                            store.trackSessionTime(sessionDuration);
                        }

                        // If we were tracking a screen view, end it
                        if (store.currentScreen) {
                            const screenDuration = Math.floor((Date.now() - store.screenStartTime) / 1000);
                            // You might want to track screen duration separately
                            set({ currentScreen: null });
                        }
                    }
                };

                // Subscribe to app state changes
                const subscription = AppState.addEventListener('change', handleAppStateChange);

                // Return cleanup function
                return () => {
                    subscription.remove();

                    // Track the final session duration when component unmounts
                    const sessionDuration = Math.floor((Date.now() - get().sessionStartTime) / 1000);
                    if (sessionDuration > 0) {
                        get().trackSessionTime(sessionDuration);
                    }
                };
            },

            // Clear only profile data
            clearProfile: () => set((state) => ({
                ...state,
                profile: null
            })),
        }),
        {
            name: STORAGE_KEY,
            storage: createJSONStorage(() => AsyncStorage),
            onRehydrateStorage: () => (state) => {
                if (state) {
                    state.setIsLoading(false);
                }
            },
        }
    )
);
// Hook for fetching and updating user data
export const useFetchUserData = () => {
    const updateProfile = useUserDataStore(state => state.updateProfile);

    const fetchAndUpdateUserData = async () => {
        try {
            const response = await axios.get('/Customer/GetProfile');

            console.log('profile...................', response)
            if (!response?.data?.data) {
                throw new Error('Invalid response format from profile API');
            }

            const userData = response.data.data;

            // Update the user store with fetched data
            updateProfile({
                email: userData.email,
                username: userData.email, // Using email as username if not provided
                phoneNumber: userData.phoneNumber,
                location: userData.address,
                state: userData.state,
                avatar: userData.profileImageURL,
                referralCode: userData.referralCode,
                points: userData.points,
                updatedAt: new Date().toISOString(),
                firstName: userData.firstName,
                lastName: userData.lastName,
                dob: userData.dateOfBirth,
                createdAt: userData.createdAt,  // TODO: check if this is correct   
                healthDetailDTO: userData.healthDetailDTO
            });

            return userData;

        } catch (error) {
            console.error('Error fetching user data:', error);
            throw error;
        }
    };
    const fetchUserCustomerID = async () => {
        try {
            const response = await axios.get('/Customer/GetProfileIdentification');

            if (!response?.data?.data) {
                throw new Error('Invalid response format from Profile Identification API');
            }

            const userData = response.data.data;

            // Update the user store with fetched data  
            updateProfile({
                customerID: userData.customerID,
            });

            return userData;

        } catch (error) {
            console.error('Error fetching user data:', error);
            throw error;
        }

    }
    return {
        fetchAndUpdateUserData, fetchUserCustomerID
    };
};

// Initialize store
export const initializeUserDataStore = () => {
    const cleanup = useUserDataStore.getState().initializeAppStateListeners();
    return cleanup;
};