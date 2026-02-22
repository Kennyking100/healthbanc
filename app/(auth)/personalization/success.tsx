import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Dimensions, ImageBackground, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import { s } from 'react-native-size-matters';
import { useWellness } from '@/context/WellnessContext';
import { useUserDataStore } from '@/store/userDataStore';
import { useSubmitResponses } from '@/hooks/usePersonalExperience';
import { useOnboarding } from '@/context/OnboardingContext';
import { useLogger } from '@/context/LogtailProvider';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function SuccessScreen() {
    const { name = 'Zainab' } = useLocalSearchParams();
    const responses = useSubmitResponses();
    const [loading, setLoading] = useState(true);
    const { log } = useLogger();
    const Profile = useUserDataStore(state => state.profile);

    const handleGoToDashboard = () => {
        router.replace('/(tabs)');
    };


    const {

        selectedInterests,
        selectedGoals,
        questionAnswers,
        selectedProfession,
        lifestyleAnswers
    } = useWellness();
    console.log("SELECTED Profession", selectedProfession)
    console.log("SELECTED Goals", selectedGoals)
    console.log("SELECTED Interests", selectedInterests)
    console.log("SELECTED Question Answers", questionAnswers)
    console.log("SELECTED Lifestyle Answers", lifestyleAnswers)
    const buildPayload = ({
        selectedGoals,
        selectedInterests,
        selectedProfession,
        questionAnswers,
        lifestyleAnswers
    }) => {
        const profession = selectedProfession?.[0];

        return {
            submitLifestyleAnswersDTO: {
                wellnessGoalIds: selectedGoals?.map(g => g?.id) || [],
                healthInterestIds: selectedInterests?.map(i => i?.id) || [],
                ...(profession?.id === "custom"
                    ? { customProfession: profession?.name ?? null }
                    : { professionId: profession?.id ?? null }),
                answers: (questionAnswers || [])
                    .filter(ans =>
                        ans &&
                        typeof ans.questionId === 'number' &&
                        Array.isArray(ans.optionIds) &&
                        !ans.optionIds.includes(undefined)
                    )
                    .map(ans => ({
                        questionId: ans.questionId,
                        optionIds: ans.optionIds,
                        ...(ans.customAnswer && { customAnswer: ans.customAnswer })
                    })),
                lifeStyleQuestionId: lifestyleAnswers?.[0]?.questionId ?? null,
                lifeStyleOptionId: lifestyleAnswers?.[0]?.optionId ?? null
            }
        };
    };


    const payload = buildPayload({
        selectedGoals,
        selectedInterests,
        selectedProfession,
        questionAnswers,
        lifestyleAnswers
    });
    console.log(JSON.stringify(payload, null, 2));
    console.log('payload', payload)
    useEffect(() => {
        const submitResponses = async () => {
            try {

                const response = await responses.mutateAsync(payload);
                log('Submitted responses', 'info', {
                    payload: payload,
                    response: response.data,
                    error: response.error
                });
                if (response.error) {
                    console.error('Error during Submission:', response.error);
                    log('Error during Submission:', 'error', {
                        response: response.data,
                        payload: payload,
                        error: response.error
                    });
                    router.back(); // Go back if failed
                } else {
                    setLoading(false); // Success
                    log('Submission successful', 'info', {
                        response: response.data,
                        payload: payload
                    });
                }
            } catch (error) {
                log('Error during submission:', 'error', {
                    error: error,
                    payload: payload
                });
                console.error('Error during submission:', error);
                router.back(); // Go back if crashed
            }
        };

        submitResponses();
    }, []);
    console.log('lifestyleAnswers',
        questionAnswers)
    if (loading) {
        return (
            <SafeAreaView style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#4285FA" />
                <Text style={styles.loadingText}>Setting things up for you...</Text>
            </SafeAreaView>
        );
    }
    return (
        <ImageBackground
            source={require('@/assets/images/Bg-pattern.png')}
            style={styles.backgroundImage}
            resizeMode="cover"
        >
            <SafeAreaView style={styles.container}>
                {/* <View style={styles.patternBackground}>
                    {Array.from({ length: 20 }).map((_, index) => (
                        <Image
                            key={index}
                            source={{ uri: 'https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/dumbbell.svg' }}
                            style={[
                                styles.patternIcon,
                                {
                                    left: Math.random() * SCREEN_WIDTH,
                                    top: Math.random() * SCREEN_HEIGHT,
                                    transform: [{ rotate: `${Math.random() * 360}deg` }],
                                },
                            ]}
                        />
                    ))}
                </View> */}
                {/* <View style={styles.lcontainer}> */}

                <Animated.View
                    entering={FadeIn.delay(200)}
                    style={styles.content}
                >
                    <View style={styles.lcontainer}>
                        <View style={styles.iconContainer}>
                            <Image
                                source={require('@/assets/icons/heart.png')}
                                style={styles.icon}
                                resizeMode="contain"
                                tintColor="#4285FA"

                            />
                            <Image
                                source={require('@/assets/icons/some.gif')}
                                style={styles.icon}
                                resizeMode="contain"

                            />

                        </View>


                        <Text style={styles.title}>You're all set, {Profile?.displayName}!</Text>
                        <Text style={styles.subtitle}>
                            Your personalised wellness journey{'\n'}
                            on <Text style={styles.brandText}>Healthbanc</Text> starts now.
                        </Text>

                        <TouchableOpacity
                            style={styles.button}
                            onPress={handleGoToDashboard}
                        >
                            <Text style={styles.buttonText}>Go to My Dashboard</Text>
                        </TouchableOpacity>
                    </View>
                </Animated.View>
                {/* </View> */}

            </SafeAreaView>
        </ImageBackground>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,

    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'white',
    },
    loadingText: {
        marginTop: 20,
        fontSize: 16,
        color: '#666',
    },
    lcontainer: {
        width: SCREEN_WIDTH * 1.2,
        height: 500,
        marginHorizontal: 16,
        borderRadius: 200,
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'white',
        top: '15%',

    },
    backgroundImage: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    patternBackground: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        opacity: 0.05,
        overflow: 'hidden',
    },
    patternIcon: {
        position: 'absolute',
        width: 24,
        height: 24,
        tintColor: '#4285FA',
    },
    content: {
        flex: 1,

        padding: 24,


    },
    iconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        // backgroundColor: '#4285FA',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 32,
    },
    icon: {
        width: 50,
        height: 50,
        tintColor: '#34A853',
    },
    title: {
        fontSize: 24,
        fontFamily: 'Poppins',
        color: '#141414',
        textAlign: 'center',
        marginBottom: 16,
        fontWeight: '600'
    },
    subtitle: {
        fontSize: 16,
        fontFamily: 'Poppins',
        color: '#666666',
        textAlign: 'center',
        lineHeight: 28,
        marginBottom: 48,
        fontWeight: '300'
    },
    brandText: {
        fontFamily: 'Poppins-SemiBold',
        color: '#141414',
    },
    button: {
        backgroundColor: '#4285FA',
        borderRadius: 32,
        paddingVertical: 16,
        paddingHorizontal: 32,
        width: '100%',
        maxWidth: "70%",
        // marginHorizontal: 24,
    },
    buttonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
        textAlign: 'center',
    },
});