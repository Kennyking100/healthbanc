import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Alert,
    Platform,
    Linking,
    TextInput
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { setLastStep } from '@/utils/personalizationProgress';
import { ChevronLeft, ChevronDown, Search } from 'lucide-react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { PersonalizationLoadingModal } from '@/components/PersonalizationLoadingModal';
import { PushNotificationModal } from '@/components/PushNotificationModal';
import CircularProgress from '@/components/CircularProgress';
import { useOnboarding } from '@/context/OnboardingContext';
import { useAppContext } from '@/hooks/useAppContext';
import { useWellness } from '@/context/WellnessContext';
import messaging from '@react-native-firebase/messaging';
import { useNotifications } from '@/context/NotificationContext';
import { useUserDataStore } from '@/store/userDataStore';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function PreferencesScreen() {
    useEffect(() => {
        setLastStep('/personalization/fourth');
    }, []);
    const [showProfessions, setShowProfessions] = useState(false);
    const [selectedProfession, setSelectedProfession] = useState<any>(null);
    const [selectedActivities, setSelectedActivities] = useState<Record<string, number>>({});
    const [isLoading, setIsLoading] = useState(false);
    const [showNotificationModal, setShowNotificationModal] = useState(false);
    const [progress, setProgress] = useState(1);
    const [searchText, setSearchText] = useState('');
    const [showCustomInput, setShowCustomInput] = useState(false);
    const [customProfession, setCustomProfession] = useState('');
    const FCM_TOKEN_KEY = '@fcm_token';

    const {
        onboardingLifeStyleData: lifestyleData,
        onboardingProfessionData: professionsData,
        loading,
        error: dataError,
        setHasCompletedOnboarding
    } = useOnboarding();
    // const {
    //     // completeOnboardingStep,
    //     updateOnboardingStep,
    // } = useUserDataStore(state => ({
    //     // completeOnboardingStep: state.completeOnboardingStep,
    //     updateOnboardingStep: state.updateOnboardingStep,
    // }));
    // updateOnboardingStep(4);

    const {
        selectedInterests,
        selectProfession,
        deselectProfession,
        saveLifestyleAnswer,
        selectedProfession: storeProfession,
        lifestyleAnswers,
    } = useWellness();

    const {
        // onboarding: { setHasCompletedOnboarding },
        // wellness: { selectedGoals, saveAnswer, questionAnswers },
        wellnessActivities, // Using our new wellness activities context
    } = useAppContext();


    const { fcmToken } = useNotifications();

    // Hydrate UI from stored selections
    useEffect(() => {
        if (storeProfession && storeProfession[0]) {
            setSelectedProfession(storeProfession[0]);
        }
        if (Array.isArray(lifestyleAnswers)) {
            const map: Record<string, number> = {};
            lifestyleAnswers.forEach((ans: any) => {
                if (ans && typeof ans.questionId === 'number' && typeof ans.optionId === 'number') {
                    map[ans.questionId] = ans.optionId;
                }
            });
            setSelectedActivities(map);
        }
    }, [storeProfession, lifestyleAnswers]);

    // Function to handle activity selection
    const handleActivitySelection = (questionText, questionId, optionId) => {
        saveLifestyleAnswer(questionText, questionId, optionId);

        setSelectedActivities(prev => ({
            ...prev,
            [questionId]: optionId
        }));
    };

    const handleFinish = async () => {
        setIsLoading(true);

        try {
            // Simulate API call to save preferences
            await new Promise(resolve => setTimeout(resolve, 2000));
            setHasCompletedOnboarding(true);
            // Show notification modal after loading
            setIsLoading(false);
            setShowNotificationModal(true);
        } catch (error) {
            console.error('Error saving preferences:', error);
            setIsLoading(false);
        }
    };

    const handleEnableNotifications = async () => {
        console.log("HERE");
        try {
            // Ensure messaging is initialized (optional delay can help with startup timing issues)
            // await messaging().registerDeviceForRemoteMessages();

            const status = await messaging().requestPermission();
            console.log('Status:....................', status);

            const enabled =
                status === messaging.AuthorizationStatus.AUTHORIZED ||
                status === messaging.AuthorizationStatus.PROVISIONAL;

            console.log('Notification permission status:', status);

            if (enabled) {
                const storedToken = await AsyncStorage.getItem(FCM_TOKEN_KEY);
                console.log('Stored token:....................', storedToken);

                // const token = await messaging().getToken();
                // console.log('FCM Token:', token);

                // setShowNotificationModal(false);
                router.replace('/personalization/success');
            } else {
                Alert.alert(
                    'Notifications Disabled',
                    'To receive important updates, please enable notifications in your device settings.',
                    [
                        { text: 'Cancel', style: 'cancel' },
                        {
                            text: 'Open Settings',
                            onPress: () => {
                                if (Platform.OS === 'ios') {
                                    Linking.openURL('app-settings:');
                                } else {
                                    Linking.openSettings();
                                }
                            }
                        }
                    ]
                );
            }
        } catch (error) {
            console.error('Error requesting notification permission:', error);
            Alert.alert('Notification Permission', 'Failed to enable notifications. Please try again.\n' + error?.message);
        }
    };



    const handleSkipNotifications = () => {
        setShowNotificationModal(false);
        router.replace('/personalization/success');
    };

    const handleSkip = () => {
        router.replace('/(tabs)');
    };

    const isFormValid = () => {
        // Check if profession is selected
        if (!selectedProfession) return false;

        // Check if all lifestyle questions have answers
        if (!lifestyleData || !Array.isArray(lifestyleData)) return false;

        // Make sure each lifestyle question has a selected option
        return lifestyleData.every(question =>
            selectedActivities[question.id] !== undefined
        );
    };

    // Ensure lifestyleData is an array
    const lifestyleQuestions = Array.isArray(lifestyleData) ? lifestyleData :
        (lifestyleData ? [lifestyleData] : []);

    // Add this function to filter professions
    const filteredProfessions = professionsData?.filter(profession =>
        profession.name.toLowerCase().includes(searchText.toLowerCase())
    ) || [];

    // Add this function to handle custom profession
    const handleCustomProfession = (text: string) => {
        setCustomProfession(text);
        if (text.trim()) {
            const customProf = { id: 'custom', name: text, isCustom: true };
            selectProfession(customProf);
            setSelectedProfession(customProf);
        }
    };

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
                    <CircularProgress num={4} progress={progress} />
                </View>

                <Animated.View entering={FadeInDown.delay(100)}>
                    <Text style={styles.title}>Profession & Lifestyle Questions</Text>
                    <Text style={styles.subtitle}>
                        Tell us a bit about your work and daily life
                    </Text>

                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Profession</Text>
                        <TouchableOpacity
                            style={styles.dropdown}
                            onPress={() => setShowProfessions(!showProfessions)}
                        >
                            <Text style={[
                                styles.dropdownText,
                                selectedProfession ? styles.dropdownTextSelected : null
                            ]}>
                                {selectedProfession?.name || 'Select Profession'}
                            </Text>
                            <ChevronDown color="#666666" size={20} />
                        </TouchableOpacity>

                        {showProfessions && (
                            <View style={styles.dropdownListContainer}>
                                <View style={styles.searchContainer}>
                                    <Search size={20} color="#666666" />
                                    <TextInput
                                        style={styles.searchInput}
                                        placeholder="Search professions..."
                                        value={searchText}
                                        onChangeText={setSearchText}
                                        placeholderTextColor="#666666"
                                    />
                                </View>
                                <ScrollView
                                    style={styles.dropdownList}
                                    showsVerticalScrollIndicator={false}
                                    nestedScrollEnabled={true}
                                >
                                    {filteredProfessions.map((profession) => (
                                        <TouchableOpacity
                                            key={profession.id}
                                            style={styles.dropdownItem}
                                            onPress={() => {
                                                selectProfession(profession);
                                                setSelectedProfession(profession);
                                                setShowProfessions(false);
                                                setSearchText('');
                                                setShowCustomInput(false);
                                            }}
                                        >
                                            <Text style={[
                                                styles.dropdownItemText,
                                                selectedProfession?.id === profession.id && styles.dropdownItemTextSelected
                                            ]}>
                                                {profession.name}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                    <TouchableOpacity
                                        style={styles.dropdownItem}
                                        onPress={() => {
                                            setShowCustomInput(!showCustomInput);
                                            if (!showCustomInput) {
                                                setCustomProfession('');
                                            }
                                        }}
                                    >
                                        <Text style={styles.dropdownItemText}>
                                            {showCustomInput ? '× Cancel Custom' : '+ Add Custom Profession'}
                                        </Text>
                                    </TouchableOpacity>
                                    {showCustomInput && (
                                        <View style={styles.customInputContainer}>
                                            <TextInput
                                                style={styles.customInput}
                                                placeholder="Enter your profession"
                                                value={customProfession}
                                                onChangeText={handleCustomProfession}
                                                placeholderTextColor="#666666"
                                                autoFocus
                                            />
                                            <TouchableOpacity
                                                style={[
                                                    styles.customInputButton,
                                                    !customProfession.trim() && styles.customInputButtonDisabled
                                                ]}
                                                onPress={() => {
                                                    if (customProfession.trim()) {
                                                        setShowProfessions(false);
                                                        setSearchText('');
                                                        setShowCustomInput(false);
                                                    }
                                                }}
                                                disabled={!customProfession.trim()}
                                            >
                                                <Text style={styles.customInputButtonText}>Done</Text>
                                            </TouchableOpacity>
                                        </View>
                                    )}
                                </ScrollView>
                            </View>
                        )}
                    </View>

                    {lifestyleQuestions.map((question) => (
                        <View key={question.id} style={styles.section}>
                            <Text style={styles.sectionTitle}>
                                {question.questionText}
                            </Text>
                            {question.options && question.options.map((option) => (
                                <TouchableOpacity
                                    key={option.id}
                                    style={[
                                        styles.activityOption,
                                        selectedActivities[question.id] === option.id && styles.activityOptionSelected,
                                    ]}
                                    onPress={() => handleActivitySelection(question.questionText, question.id, option.id)}
                                >
                                    <View style={[
                                        styles.radio,
                                        selectedActivities[question.id] === option.id && styles.radioSelected,
                                    ]}>
                                        {selectedActivities[question.id] === option.id && (
                                            <View style={styles.radioInner} />
                                        )}
                                    </View>
                                    <Text style={[
                                        styles.activityText,
                                        selectedActivities[question.id] === option.id && styles.activityTextSelected,
                                    ]}>
                                        {option.optionText}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    ))}
                </Animated.View>
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={[
                        styles.finishButton,
                        !isFormValid() && styles.finishButtonDisabled,
                    ]}
                    onPress={handleFinish}
                    disabled={!isFormValid()}
                >
                    <Text style={styles.finishButtonText}>Finish</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.skipButton}
                    onPress={handleSkip}
                >
                    <Text style={styles.skipButtonText}>I'll do this later</Text>
                </TouchableOpacity>
            </View>

            <PersonalizationLoadingModal visible={isLoading} />
            <PushNotificationModal
                visible={showNotificationModal}
                onEnable={handleEnableNotifications}
                onSkip={handleSkipNotifications}
            />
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
        marginLeft: 5,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
        flexDirection: 'row',
    },
    title: {
        fontSize: 24,
        fontFamily: 'Poppins-SemiBold',
        color: '#141414',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
        color: '#666666',
        marginBottom: 32,
    },
    section: {
        marginBottom: 32,
    },
    sectionTitle: {
        fontSize: 18,
        fontFamily: 'Poppins-SemiBold',
        color: '#141414',
        marginBottom: 16,
    },
    dropdown: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E8F2FE',
        padding: 16,
    },
    dropdownText: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
        color: '#666666',
    },
    dropdownTextSelected: {
        color: '#141414',
        fontFamily: 'Poppins-Medium',
    },
    dropdownListContainer: {
        position: 'relative',
        zIndex: 1000,
    },
    dropdownList: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E8F2FE',
        marginTop: 8,
        maxHeight: 200,
    },
    dropdownItem: {
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F8F9FA',
    },
    dropdownItemText: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
        color: '#666666',
    },
    dropdownItemTextSelected: {
        color: '#4285FA',
        fontFamily: 'Poppins-Medium',
    },
    activityOption: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E8F2FE',
        padding: 16,
        marginBottom: 12,
    },
    activityOptionSelected: {
        backgroundColor: '#F8F9FA',
        borderColor: '#0F4BFF',
    },
    radio: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: '#E8F2FE',
        marginRight: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    radioSelected: {
        borderColor: '#0F4BFF',
    },
    radioInner: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#0F4BFF',
    },
    activityText: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
        color: '#666666',
    },
    activityTextSelected: {
        color: '#141414',
        fontFamily: 'Poppins-Medium',
    },
    footer: {
        padding: 24,
        borderTopWidth: 1,
        borderTopColor: '#F8F9FA',
    },
    finishButton: {
        backgroundColor: '#0F4BFF',
        borderRadius: 32,
        paddingVertical: 16,
        alignItems: 'center',
        marginBottom: 16,
    },
    finishButtonDisabled: {
        backgroundColor: '#E0E0E0',
    },
    finishButtonText: {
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
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#E8F2FE',
        backgroundColor: '#FFFFFF',
    },
    searchInput: {
        flex: 1,
        marginLeft: 8,
        fontSize: 14,
        fontFamily: 'Poppins',
        color: '#141414',
    },
    customInputContainer: {
        padding: 12,
        borderTopWidth: 1,
        borderTopColor: '#E8F2FE',
    },
    customInput: {
        borderWidth: 1,
        borderColor: '#E8F2FE',
        borderRadius: 8,
        padding: 12,
        fontSize: 14,
        fontFamily: 'Poppins',
        color: '#141414',
        marginBottom: 8,
    },
    customInputButton: {
        backgroundColor: '#4285FA',
        borderRadius: 8,
        padding: 12,
        alignItems: 'center',
    },
    customInputButtonText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontFamily: 'Poppins-Medium',
    },
    customInputButtonDisabled: {
        backgroundColor: '#E0E0E0',
    },
});