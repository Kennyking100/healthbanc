import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import CircularProgress from '@/components/CircularProgress';
import { useOnboarding } from '@/context/OnboardingContext';
import { clearPersonalizationProgress, setLastStep } from '@/utils/personalizationProgress';
import { useWellness } from '@/context/WellnessContext';
import { useAppContext } from '@/hooks/useAppContext';
import { useUserDataStore } from '@/store/userDataStore';

interface Activity {
    id: string;
    title: string;
    icon: string;
}

// const activities: Activity[] = [
//     {
//         id: 'gym',
//         title: 'Gym workouts',
//         icon: 'https://raw.githubusercontent.com/healthbanc/assets/main/icons/gym.png',
//     },
//     {
//         id: 'yoga',
//         title: 'Yoga',
//         icon: 'https://raw.githubusercontent.com/healthbanc/assets/main/icons/yoga.png',
//     },
//     {
//         id: 'sports',
//         title: 'Sports Training',
//         icon: 'https://raw.githubusercontent.com/healthbanc/assets/main/icons/sports.png',
//     },
//     {
//         id: 'meditation',
//         title: 'Meditation',
//         icon: 'https://raw.githubusercontent.com/healthbanc/assets/main/icons/meditation.png',
//     },
//     {
//         id: 'spa',
//         title: 'Spa & Massage\nTherapy',
//         icon: 'https://raw.githubusercontent.com/healthbanc/assets/main/icons/spa.png',
//     },
//     {
//         id: 'dance',
//         title: 'Dance',
//         icon: 'https://raw.githubusercontent.com/healthbanc/assets/main/icons/dance.png',
//     },
//     {
//         id: 'swimming',
//         title: 'Swimming',
//         icon: 'https://raw.githubusercontent.com/healthbanc/assets/main/icons/swimming.png',
//     },
// ];

export default function WellnessInterestsScreen() {
    useEffect(() => {
        setLastStep('/personalization/fifth');
    }, []);
    const [selectedActivities, setSelectedActivities] = useState<Set<string>>(new Set());
    const [progress, setProgress] = useState(0.6);
    const { onboardingWellnessData: DataOnboarding, loading: isLoading, error: error, setHasCompletedOnboarding, hasCompletedOnboarding } = useOnboarding();
    console.log('Wellness', DataOnboarding, hasCompletedOnboarding)
    // const {
    //     completeOnboardingStep,
    // } = useUserDataStore(state => ({
    //     completeOnboardingStep: state.completeOnboardingStep,
    // }));
    console.log("wellness intrests",)
    const {
        selectedGoals,
        // isLoading,
        saveAnswer,
        questionAnswers,
        selectInterest,
        isInterestSelected,
        deselectInterest

    } = useWellness();
    // console.log('selectedGoals', selectedGoals[0])
    // console.log('questionAnswers', questionAnswers)
    // console.log('DataOnboarding', DataOnboarding)
    const {
        // onboarding: { setHasCompletedOnboarding },
        // wellness: { selectedGoals, saveAnswer, questionAnswers },
        wellnessActivities, // Using our new wellness activities context
    } = useAppContext();
    // console.log('selectedGoals', selectedGoals[0].questions,)
    // console.log('questionAnswers', questionAnswers)
    // console.log('Wellness', DataOnboarding)
    // Helper function to convert selected IDs to string format for this component
    const isActivitySelected = (activityId: string | number) => {
        // Handle both string and number IDs
        const numericId = typeof activityId === 'string' ? parseInt(activityId, 10) : activityId;
        return wellnessActivities.isActivitySelected(numericId);
    };

    // Hydrate local selection from store on mount
    useEffect(() => {
        const setFromStore = new Set<string | number>();
        wellnessActivities.selectedActivities.forEach((act: any) => setFromStore.add(act.id));
        setSelectedActivities(new Set(Array.from(setFromStore)) as any);
    }, [wellnessActivities.selectedActivities]);

    // Handler for toggling activity selection
    const toggleActivity = (activity: any) => {
        // Handle both string and number IDs
        const activityId = activity.id
        if (isInterestSelected(activityId)) {
            deselectInterest(activityId);
        } else {
            selectInterest(activity);
        }
        // const numericId = typeof activityId === 'string' ? parseInt(activityId, 10) : activityId;
        // console.log('numid', numericId)
        // wellnessActivities.toggleActivitySelection(numericId);
        setSelectedActivities(prev => {
            const newSet = new Set(prev);
            if (newSet.has(activityId)) {
                newSet.delete(activityId);
            } else {
                newSet.add(activityId);
            }
            return newSet;
        });
    };


    const handleContinue = async () => {
        // You might want to save activities to wellness context if needed
        if (selectedGoals[0]?.questions) {
            // Example of integration with wellness context if needed
            saveAnswer('selectedActivities', [...wellnessActivities.selectedActivities.map(act => act.id)]);
        }
        // completeOnboardingStep('step-3');
        await clearPersonalizationProgress();
        router.push('/personalization/fourth');
    };

    const handleSkip = () => {
        router.replace('/(tabs)');
    };

    // Count of selected activities for button enabling
    const selectedActivitiesCount = wellnessActivities.selectedActivities.length;

    // Log data for debugging
    useEffect(() => {
        console.log('State changed:', {
            selectedGoals,
            questionAnswers: questionAnswers.length,
            selectedActivitiesCount: wellnessActivities.selectedActivities.length,
            selectedActivitiesLocal: selectedActivities.size
        });
    }, [selectedGoals, questionAnswers, wellnessActivities, selectedActivities]);

    // Show loading state while data is loading
    if (wellnessActivities.isLoading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity
                        onPress={() => router.back()}
                        style={styles.backButton}
                    >
                        <ChevronLeft color="#141414" size={24} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Personalise</Text>
                    <View style={{ width: 40 }} />
                </View>
                <View style={styles.loadingContainer}>
                    <Text style={styles.loadingText}>Loading wellness activities...</Text>
                </View>
            </SafeAreaView>
        );
    }






    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity
                    onPress={() => router.back()}
                    style={styles.backButton}
                >
                    <ChevronLeft color="#141414" size={24} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Personalise</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.progress}>
                    <CircularProgress num={3} progress={progress} />

                </View>

                <Animated.View entering={FadeInDown.delay(100)}>
                    <Text style={styles.title}>Health & Wellness Interests</Text>
                    <Text style={styles.subtitle}>What activities are you interested in?</Text>
                    <Text style={styles.hint}>(Select all that interest you)</Text>

                    <View style={styles.activitiesGrid}>
                        {DataOnboarding?.map((activity, index) => (
                            <Animated.View
                                key={activity.id}
                                entering={FadeInDown.delay(index * 100)}
                                style={styles.activityContainer}
                            >
                                <TouchableOpacity
                                    style={[
                                        styles.activityCard,
                                        selectedActivities.has(activity.id) && styles.activityCardSelected,
                                    ]}
                                    onPress={() => toggleActivity(activity)}
                                >
                                    <Image
                                        source={{ uri: activity.imgUrl }}
                                        style={styles.activityIcon}
                                    />
                                    <Text style={styles.activityTitle}>{activity.name}</Text>
                                    {selectedActivities.has(activity.id) && (
                                        <View style={styles.checkOverlay}>
                                            <Ionicons name="checkmark-circle" size={24} color="#007AFF" />
                                        </View>
                                    )}
                                </TouchableOpacity>
                            </Animated.View>
                        ))}
                    </View>
                </Animated.View>
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={[
                        styles.continueButton,
                        selectedActivities.size === 0 && styles.continueButtonDisabled,
                    ]}
                    onPress={handleContinue}
                    disabled={selectedActivities.size === 0}
                >
                    <Text style={styles.continueButtonText}>Save & Continue</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.skipButton}
                    onPress={handleSkip}
                >
                    <Text style={styles.skipButtonText}>I'll do this later</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F8F9FA',
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F8F9FA',
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold',
        color: '#141414',
    },
    content: {
        flex: 1,
        padding: 24,
    },
    progress: {
        width: 48,
        height: 48,
        // borderRadius: 24,
        // borderWidth: 2,
        // backgroundColor: '#fff',
        marginLeft: 5,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
        flexDirection: 'row',
    },
    step: {
        fontSize: 14,
        fontFamily: 'Poppins-Medium',
        color: '#666666',
    },
    title: {
        fontSize: 24,
        fontFamily: 'Poppins-SemiBold',
        color: '#141414',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 18,
        fontFamily: 'Poppins-Medium',
        color: '#141414',
        marginBottom: 4,
    },
    hint: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        color: '#666666',
        fontStyle: 'italic',
        marginBottom: 32,
    },
    activitiesGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginHorizontal: -8,
    },
    activityContainer: {
        width: '50%',
        padding: 8,
    },
    activityCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 24,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E8F2FE',
    },
    activityCardSelected: {
        backgroundColor: '#F8F9FA',
        borderColor: '#0F4BFF',
    },
    activityIcon: {
        width: 64,
        height: 64,
        marginBottom: 16,
    },
    activityTitle: {
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
        color: '#141414',
        textAlign: 'center',
    },
    checkOverlay: {
        position: 'absolute',
        top: 8,
        right: 8,
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    footer: {
        padding: 24,
        borderTopWidth: 1,
        borderTopColor: '#F8F9FA',
    },
    continueButton: {
        backgroundColor: '#0F4BFF',
        borderRadius: 32,
        paddingVertical: 16,
        alignItems: 'center',
        marginBottom: 16,
    },
    continueButtonDisabled: {
        backgroundColor: '#E0E0E0',
    },
    continueButtonText: {
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
        color: '#FFFFFF',
    },
    skipButton: {
        alignItems: 'center',
    },
    skipButtonText: {
        fontSize: 14,
        fontFamily: 'Poppins',
        color: '#4285FA',
        fontWeight: '500',
    },
});