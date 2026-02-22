import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Image,
    ScrollView,
    ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import CircularProgress from '@/components/CircularProgress';
import { useOnboarding } from '@/context/OnboardingContext';
import Header from '@/components/ui/header';
import { getLastStep, setLastStep } from '@/utils/personalizationProgress';
import { useWellness } from '@/context/WellnessContext';
import { useUserDataStore } from '@/store/userDataStore';
import type { OnboardingItem } from '@/context/OnboardingContext';

export default function WellnessGoalsScreen() {
    const { onboardingData: DataOnboarding, loading: isLoading, error } = useOnboarding();
    const goals = DataOnboarding || [];

    // Use a ref to track initialization
    const initialized = useRef(false);

    // Only select the specific functions we need from the store
    const setOnboardingTotalSteps = useUserDataStore(state => state.setOnboardingTotalSteps);
    const saveGoalSelections = useUserDataStore(state => state.saveGoalSelections);
    // const completeOnboardingStep = useUserDataStore(state => state.completeOnboardingStep);
    // Initialize onboarding once when component mounts
    useEffect(() => {
        if (!initialized.current) {
            setOnboardingTotalSteps(4);
            initialized.current = true;
        }
    }, []);

    // mark this step as last step
    useEffect(() => {
        setLastStep('/personalization');
    }, []);

    // Resume from last saved step if available
    useEffect(() => {
        (async () => {
            const last = await getLastStep();
            if (last && last !== '/personalization') {
                router.replace(last);
            }
        })();
    }, []);

    // Use our wellness context
    const {
        selectGoal,
        deselectGoal,
        isGoalSelected,
        selectedGoals,
    } = useWellness();

    // Fixed progress value instead of state
    const progress = 0.3;

    const toggleGoal = (goal: OnboardingItem) => {
        if (isGoalSelected(goal.id)) {
            deselectGoal(goal.id);
        } else {
            selectGoal(goal);
        }
    };

    const handleSelectAll = () => {
        if (goals && goals.length > 0) {
            // Create a local copy to avoid potential issues with mutable data
            const goalsToSelect = [...goals];
            goalsToSelect.forEach(goal => selectGoal(goal));
        }
    };

    const handleContinue = () => {
        if (selectedGoals.length > 0) {
            saveGoalSelections(selectedGoals);
            // completeOnboardingStep('step-1')
            router.push('/personalization/second');
        }
    };

    const handleSkip = () => {
        router.replace('/(tabs)');
    };

    if (isLoading) {
        return (
            <View style={styles.loader}>
                <ActivityIndicator size="large" color="#2563EB" />
            </View>
        );
    }

    if (error) {
        return (
            <View style={styles.loader}>
                <Text>Failed to load wellness goals.</Text>
            </View>
        );
    }

    if (!goals.length) {
        return (
            <View style={styles.loader}>
                <Text>No wellness goals available.</Text>
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <Header title='Personalise' />

            <View style={styles.contenttop}>
                <View style={styles.progress}>
                    <CircularProgress progress={progress} />
                </View>
                <Text style={styles.title}>What is your wellness goal?</Text>
                <Text style={styles.subtitle}>Choose at least 1 goal.</Text>
            </View>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.cardScroll}
                contentContainerStyle={styles.goalsContainer}
            >
                {goals?.map((goal, index) => (
                    <Animated.View
                        key={goal.id}
                        entering={FadeInRight.delay(index * 100)}
                        style={styles.goalCardContainer}
                    >
                        <TouchableOpacity
                            style={[
                                styles.goalCard,
                                isGoalSelected(goal.id) && styles.goalCardSelected,
                            ]}
                            onPress={() => toggleGoal(goal)}
                        >
                            <Image
                                source={{ uri: goal.imgUrl }}
                                style={[
                                    styles.goalImage,
                                    isGoalSelected(goal.id) && styles.goalImageSelected,
                                ]}
                            />
                            <View style={styles.goalContent}>
                                <View style={styles.overlay} />
                                <Text style={styles.goalTitle}>{goal.title}</Text>
                                <Text style={styles.goalCategory}>{goal.description || goal.category}</Text>
                            </View>
                            <View
                                style={[
                                    styles.checkbox,
                                    isGoalSelected(goal.id) && styles.checkboxSelected,
                                ]}
                            >
                                {isGoalSelected(goal.id) && (
                                    <Ionicons name="checkmark" size={16} color="#4285FA" />
                                )}
                            </View>
                        </TouchableOpacity>
                    </Animated.View>
                ))}
            </ScrollView>

            <TouchableOpacity style={styles.selectAllButton} onPress={handleSelectAll}>
                <Text style={styles.selectAllText}>All of the above</Text>
            </TouchableOpacity>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={[
                        styles.continueButton,
                        selectedGoals.length === 0 && styles.continueButtonDisabled,
                    ]}
                    onPress={handleContinue}
                    disabled={selectedGoals.length === 0}
                >
                    <Text style={styles.continueButtonText}>Save & Continue</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
                    <Text style={styles.skipButtonText}>I'll do this later</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

// Keep the existing styles as they are
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    loader: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F8F9FA',
    },
    backButton: { width: 40, height: 40 },
    headerTitle: {
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold',
        color: '#141414',
        textAlign: 'center',
        flex: 1,
    },
    contenttop: {
        flex: 1,
        paddingHorizontal: 24,
        paddingBottom: 5,
    },
    progress: {
        width: 30,
        height: 48,
        marginLeft: 5,
        marginBottom: 12,
        marginTop: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    title: {
        fontSize: 16,
        fontFamily: 'Poppins',
        color: '#141414',
        marginBottom: 8,
        fontWeight: '600',
    },
    subtitle: {
        fontSize: 14,
        fontFamily: 'Poppins',
        color: '#666666',
        fontWeight: '400',
    },
    goalCardContainer: { marginRight: 16, marginLeft: 20, marginTop: 100 },
    goalCard: {
        width: 250,
        height: 330,
        borderRadius: 12,
        overflow: 'hidden',
        position: 'relative',
        backgroundColor: '#eee',
    },
    goalImage: { width: 250, height: 330 },
    goalContent: {
        position: 'absolute',
        bottom: 220,
        left: 0,
        padding: 16,
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        // backgroundColor: 'rgba(16, 15, 15, 0.45)',
        zIndex: -1,
    },
    goalCategory: {
        fontSize: 12,
        fontFamily: 'Poppins',
        color: '#fff',
        fontWeight: '400',
    },
    goalTitle: {
        fontSize: 14,
        fontFamily: 'Poppins',
        color: '#fff',
        fontWeight: '600',
        lineHeight: 24,
    },
    checkbox: {
        position: 'absolute',
        top: 280,
        right: 16,
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: '#FFFFFF',
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkboxSelected: {
        borderColor: '#4285FA',
        backgroundColor: '#FFFFFF',
    },
    goalImageSelected: {
        borderWidth: 2,
        borderRadius: 12,
        borderColor: '#4285FA',
    },
    goalsContainer: {},
    goalCardSelected: {
        borderColor: '#34A853',
        backgroundColor: '#F8F9FA',
    },
    cardScroll: {},
    selectAllButton: {
        paddingVertical: 16,
        paddingHorizontal: 24,
        borderRadius: 32,
        borderWidth: 1,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
        marginBottom: 15,
        borderColor: '#E9F2FE',
        width: '90%',
    },
    selectAllText: {
        fontSize: 14,
        fontFamily: 'Poppins',
        color: '#141414',
        fontWeight: '400',
    },
    footer: {
        padding: 24,
        borderTopWidth: 1,
        borderTopColor: '#F8F9FA',
    },
    continueButton: {
        backgroundColor: '#4285FA',
        borderRadius: 32,
        paddingVertical: 16,
        alignItems: 'center',
        marginBottom: 16,
        width: '100%',
        maxWidth: 400,
    },
    continueButtonDisabled: {
        backgroundColor: '#E0E0E0',
    },
    continueButtonText: {
        fontSize: 16,
        fontFamily: 'Poppins',
        color: '#FFFFFF',
        fontWeight: '500',
    },
    skipButton: { alignItems: 'center' },
    skipButtonText: {
        fontSize: 14,
        fontFamily: 'Poppins',
        color: '#4285FA',
        fontWeight: '500',
    },
});