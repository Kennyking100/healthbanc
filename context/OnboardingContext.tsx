import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import axios from '@/utils/api';

// Define types for your onboarding data
type OnboardingWellnessItem = {
    id: number;
    title: string;
    description: string;
    imgUrl: string;
    // Add other fields as needed
};

type OnboardingWellnessContextType = {
    onboardingWellnessData: OnboardingWellnessItem[] | null;
    loading: boolean;
    error: string | null;
    hasCompletedOnboarding: boolean;
    setHasCompletedOnboarding: (completed: boolean) => Promise<void>;
};

// type WellnessDataProviderProps = {
//     children: React.ReactNode;
//     isFirstTimeUser: boolean | null;
// };

type OnboardingItem = {
    id: number;
    title: string;
    description: string;
    imgUrl: string;
    // Add other fields as needed
};

type OnboardingContextType = {
    onboardingData: OnboardingItem[] | null;
    onboardingWellnessData: OnboardingWellnessItem[] | null;
    onboardingLifeStyleData: OnboardingWellnessItem[] | null;
    onboardingProfessionData: OnboardingWellnessItem[] | null;
    loading: boolean;
    error: string | null;
    hasCompletedOnboarding: boolean;
    setHasCompletedOnboarding: (completed: boolean) => Promise<void>;
    checkOnboardingStatus: () => Promise<void>;
};

type OnboardingProviderProps = {
    children: React.ReactNode;
    isFirstTimeUser: boolean | null;
};

const OnboardingContext = createContext<OnboardingContextType | undefined>(undefined);

// Constants
const DATA_URL = '/PersonalExperience/GetWellnessGoals';
const WELLNESS_DATA_URL = '/PersonalExperience/GetHealthInterests';
const LIFESTYLE_DATA_URL = '/PersonalExperience/LifestyleQuestions';
const PROF_DATA_URL = '/PersonalExperience/Professions';

const STORAGE_KEY = 'onboardingData';
const STORAGE_KEY_WELLNESS = 'onboardingWellnessData';
const STORAGE_KEY_PROFESSION = 'onboardingProfessionData';
const STORAGE_KEY_LIFESTYLE = 'onboardingLifestyleData';


const ONBOARDING_COMPLETED_KEY = 'onboardingCompleted';

export const OnboardingProvider: React.FC<OnboardingProviderProps> = ({
    children,
    isFirstTimeUser
}) => {
    const [onboardingData, setOnboardingData] = useState<OnboardingItem[] | null>(null);
    const [onboardingWellnessData, setOnboardingWellnessData] = useState<OnboardingWellnessItem[] | null>(null);
    const [onboardingLifeStyleData, setOnboardingLifeStyleData] = useState<OnboardingWellnessItem[] | null>(null);
    const [onboardingProfessionData, setOnboardingProfessionData] = useState<OnboardingWellnessItem[] | null>(null);
    const [loading, setLoading] = useState(false);  // Start with false by default
    const [error, setError] = useState<string | null>(null);
    const [hasCompletedOnboarding, setHasCompleted] = useState(false);

    // Function to download and cache images
    const downloadImage = async (url: string, filename: string) => {
        try {
            const path = FileSystem.documentDirectory + filename;

            // Check if file exists first
            const fileInfo = await FileSystem.getInfoAsync(path);
            if (fileInfo.exists) {
                return path;
            }

            const { uri } = await FileSystem.downloadAsync(url, path);
            return uri;
        } catch (e) {
            console.warn('⚠️ Failed to download image:', url, e);
            return url; // fallback to remote URL if failed
        }
    };

    // Function to fetch and cache onboarding data - only for first time users
    const fetchAndCacheOnboardingData = async () => {
        setLoading(true);
        setError(null);
        const startTime = Date.now();

        try {
            // const response = await fetch(DATA_URL);
            const response = await axios.get(DATA_URL);
            const json = response.data;
            // if (!response.ok) {
            //     throw new Error(`HTTP error! status: ${response.status}`);
            // }

            // const json = await response.json();

            // Save raw data immediately for fast access
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(json));
            setOnboardingData(json.data || []);

            const cacheDuration = Date.now() - startTime;
            console.log(`⏱️ Onboarding data fetched in ${cacheDuration}ms`);

            // Download images in the background (non-blocking)
            (async () => {
                const imgStartTime = Date.now();
                try {
                    const patchedData = await Promise.all(
                        (json.data || []).map(async (item: any) => {
                            if (item.imgUrl) {
                                const localPath = await downloadImage(item.imgUrl, `image_${item.id}.jpg`);
                                return { ...item, imgUrl: localPath };
                            }
                            return item;
                        })
                    );

                    const finalData = { ...json, data: patchedData };
                    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(finalData));
                    setOnboardingData(patchedData);

                    const imgDuration = Date.now() - imgStartTime;
                    console.log(`✅ Onboarding images cached in ${imgDuration}ms`);
                } catch (err) {
                    console.warn('⚠️ Image download failed:', err);
                }
            })();
        } catch (err) {
            console.error('❌ Failed to fetch onboarding data:', err);
            setError('Failed to load onboarding data');
        } finally {
            setLoading(false);
        }
    };
    const fetchAndCacheOnboardingWellnessData = async () => {
        setLoading(true);
        setError(null);
        const startTime = Date.now();

        try {
            const response = await axios.get(WELLNESS_DATA_URL);
            const json = response.data;

            // if (!response.ok) {
            //     throw new Error(`HTTP error! status: ${response.status}`);
            // }

            // const json = await response.json();

            // Save raw data immediately for fast access
            await AsyncStorage.setItem(STORAGE_KEY_WELLNESS, JSON.stringify(json));
            setOnboardingWellnessData(json.data || []);

            const cacheDuration = Date.now() - startTime;
            console.log(`⏱️  Wellness fetched in ${cacheDuration}ms`);

            // Download images in the background (non-blocking)
            // (async () => {
            //     const imgStartTime = Date.now();
            //     try {
            //         const patchedData = await Promise.all(
            //             (json.data || []).map(async (item: any) => {
            //                 if (item.imgUrl) {
            //                     const localPath = await downloadImage(item.imgUrl, `image_${item.id}.jpg`);
            //                     return { ...item, imgUrl: localPath };
            //                 }
            //                 return item;
            //             })
            //         );

            //         const finalData = { ...json, data: patchedData };
            //         await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(finalData));
            //         setOnboardingData(patchedData);

            //         const imgDuration = Date.now() - imgStartTime;
            //         console.log(`✅ Onboarding images cached in ${imgDuration}ms`);
            //     } catch (err) {
            //         console.warn('⚠️ Image download failed:', err);
            //     }
            // })();
        } catch (err) {
            console.error('❌ Failed to fetch onboarding data:', err);
            setError('Failed to load onboarding data');
        } finally {
            setLoading(false);
        }
    };
    const fetchAndCacheOnboardingLifestyleData = async () => {
        setLoading(true);
        setError(null);
        const startTime = Date.now();

        try {
            const response = await axios.get(LIFESTYLE_DATA_URL);
            // if (!response.ok) {
            //     throw new Error(`HTTP error! status: ${response.status}`);
            // }

            // const json = await response.json();
            const json = response.data;

            // Save raw data immediately for fast access
            await AsyncStorage.setItem(STORAGE_KEY_LIFESTYLE, JSON.stringify(json));
            setOnboardingLifeStyleData(json.data || []);

            const cacheDuration = Date.now() - startTime;
            console.log(`⏱️  LifeStyle data fetched in ${cacheDuration}ms`);

            // Download images in the background (non-blocking)
            // (async () => {
            //     const imgStartTime = Date.now();
            //     try {
            //         const patchedData = await Promise.all(
            //             (json.data || []).map(async (item: any) => {
            //                 if (item.imgUrl) {
            //                     const localPath = await downloadImage(item.imgUrl, `image_${item.id}.jpg`);
            //                     return { ...item, imgUrl: localPath };
            //                 }
            //                 return item;
            //             })
            //         );

            //         const finalData = { ...json, data: patchedData };
            //         await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(finalData));
            //         setOnboardingData(patchedData);

            //         const imgDuration = Date.now() - imgStartTime;
            //         console.log(`✅ Onboarding images cached in ${imgDuration}ms`);
            //     } catch (err) {
            //         console.warn('⚠️ Image download failed:', err);
            //     }
            // })();
        } catch (err) {
            console.error('❌ Failed to fetch onboarding data:', err);
            setError('Failed to load onboarding data');
        } finally {
            setLoading(false);
        }
    };
    const fetchAndCacheOnboardingProfessionsData = async () => {
        setLoading(true);
        setError(null);
        const startTime = Date.now();

        try {
            const response = await axios.get(PROF_DATA_URL);
            // if (!response.ok) {
            //     throw new Error(`HTTP error! status: ${response.status}`);
            // }

            // const json = await response.json();
            const json = response.data;

            // Save raw data immediately for fast access
            await AsyncStorage.setItem(STORAGE_KEY_PROFESSION, JSON.stringify(json));
            setOnboardingProfessionData(json.data || []);

            const cacheDuration = Date.now() - startTime;
            console.log(`⏱️ Professions fetched in ${cacheDuration}ms`);

            // Download images in the background (non-blocking)
            // (async () => {
            //     const imgStartTime = Date.now();
            //     try {
            //         const patchedData = await Promise.all(
            //             (json.data || []).map(async (item: any) => {
            //                 if (item.imgUrl) {
            //                     const localPath = await downloadImage(item.imgUrl, `image_${item.id}.jpg`);
            //                     return { ...item, imgUrl: localPath };
            //                 }
            //                 return item;
            //             })
            //         );

            //         const finalData = { ...json, data: patchedData };
            //         await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(finalData));
            //         setOnboardingData(patchedData);

            //         const imgDuration = Date.now() - imgStartTime;
            //         console.log(`✅ Onboarding images cached in ${imgDuration}ms`);
            //     } catch (err) {
            //         console.warn('⚠️ Image download failed:', err);
            //     }
            // })();
        } catch (err) {
            console.error('❌ Failed to fetch onboarding data:', err);
            setError('Failed to load onboarding data');
        } finally {
            setLoading(false);
        }
    };
    // Load cached data if it exists (for returning users who need to see onboarding again)
    const loadCachedData = async () => {
        try {
            const cachedData = await AsyncStorage.getItem(STORAGE_KEY);
            const cachedDataWellness = await AsyncStorage.getItem(STORAGE_KEY_WELLNESS);
            const cachedDataLifestyle = await AsyncStorage.getItem(STORAGE_KEY_LIFESTYLE);
            const cachedDataProfessions = await AsyncStorage.getItem(STORAGE_KEY_PROFESSION);
            if (cachedData) {
                const parsedData = JSON.parse(cachedData);
                setOnboardingData(parsedData.data || []);
                console.log('📱 Using cached onboarding data');
            }
            if (cachedDataWellness) {
                const parsedData = JSON.parse(cachedDataWellness);
                setOnboardingWellnessData(parsedData.data || []);
                console.log('📱 Using cached onboarding data');
            }
            if (cachedDataLifestyle) {
                const parsedData = JSON.parse(cachedDataLifestyle);
                setOnboardingLifeStyleData(parsedData.data || []);
                console.log('📱 Using cached onboarding data');
            }
            if (cachedDataProfessions) {
                const parsedData = JSON.parse(cachedDataProfessions);
                setOnboardingProfessionData(parsedData.data || []);
                console.log('📱 Using cached onboarding data');
            }
        } catch (err) {
            console.error('❌ Failed to load cached onboarding data:', err);
        }
    };

    // Check if user has completed onboarding
    const checkOnboardingStatus = async () => {
        try {
            const status = await AsyncStorage.getItem(ONBOARDING_COMPLETED_KEY);
            setHasCompleted(status === 'true');
        } catch (err) {
            console.error('❌ Failed to check onboarding status:', err);
        }
    };

    // Set onboarding completion status
    const setHasCompletedOnboarding = async (completed: boolean) => {
        try {
            await AsyncStorage.setItem(ONBOARDING_COMPLETED_KEY, completed ? 'true' : 'false');
            setHasCompleted(completed);
        } catch (err) {
            console.error('❌ Failed to save onboarding status:', err);
        }
    };

    // Initial setup - only fetch data for first-time users
    useEffect(() => {
        const setupOnboarding = async () => {
            await checkOnboardingStatus();

            // Always load cached data first if available
            await loadCachedData();

            // Only fetch fresh data if this is a first-time user
            if (isFirstTimeUser === true) {
                console.log('🆕 First-time user - fetching onboarding data');
                await fetchAndCacheOnboardingData();
                await fetchAndCacheOnboardingWellnessData();
                await fetchAndCacheOnboardingLifestyleData();
                await fetchAndCacheOnboardingProfessionsData();
            }
        };

        if (isFirstTimeUser !== null) {
            setupOnboarding();
        }
    }, [isFirstTimeUser]);

    const value = {
        onboardingData,
        onboardingWellnessData,
        loading,
        error,
        hasCompletedOnboarding,
        setHasCompletedOnboarding,
        checkOnboardingStatus,
        onboardingLifeStyleData, onboardingProfessionData
    };

    return (
        <OnboardingContext.Provider value={value}>
            {children}
        </OnboardingContext.Provider>
    );
};

// Custom hook to use the onboarding context
export const useOnboarding = () => {
    const context = useContext(OnboardingContext);
    if (context === undefined) {
        throw new Error('useOnboarding must be used within an OnboardingProvider');
    }
    return context;
};