import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { setLastStep } from '@/utils/personalizationProgress';
import { ChevronLeft } from 'lucide-react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface MedicalCondition {
    id: string;
    name: string;
}

const commonConditions: MedicalCondition[] = [
    { id: 'diabetes', name: 'Diabetes' },
    { id: 'hypertension', name: 'Hypertension' },
    { id: 'asthma', name: 'Asthma' },
    { id: 'heart_disease', name: 'Heart Disease' },
    { id: 'arthritis', name: 'Arthritis' },
    { id: 'allergies', name: 'Allergies' },
];

export default function MedicalHistoryScreen() {
    const [selectedConditions, setSelectedConditions] = useState<Set<string>>(new Set());
    const [medications, setMedications] = useState('');
    const [allergies, setAllergies] = useState('');
    const [familyHistory, setFamilyHistory] = useState('');
    useEffect(() => {
        setLastStep('/personalization/third');
    }, []);

    const THIRD_STATE_KEY = 'personalization:thirdState';

    // hydrate
    useEffect(() => {
        (async () => {
            try {
                const raw = await AsyncStorage.getItem(THIRD_STATE_KEY);
                if (!raw) return;
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed?.selectedConditions)) {
                    setSelectedConditions(new Set(parsed.selectedConditions));
                }
                if (typeof parsed?.medications === 'string') setMedications(parsed.medications);
                if (typeof parsed?.allergies === 'string') setAllergies(parsed.allergies);
                if (typeof parsed?.familyHistory === 'string') setFamilyHistory(parsed.familyHistory);
            } catch { }
        })();
    }, []);

    // persist on change
    useEffect(() => {
        (async () => {
            try {
                const payload = {
                    selectedConditions: Array.from(selectedConditions),
                    medications,
                    allergies,
                    familyHistory,
                };
                await AsyncStorage.setItem(THIRD_STATE_KEY, JSON.stringify(payload));
            } catch { }
        })();
    }, [selectedConditions, medications, allergies, familyHistory]);

    const toggleCondition = (conditionId: string) => {
        setSelectedConditions(prev => {
            const newSet = new Set(prev);
            if (newSet.has(conditionId)) {
                newSet.delete(conditionId);
            } else {
                newSet.add(conditionId);
            }
            return newSet;
        });
    };

    const handleContinue = () => {
        router.push('/personalization/fourth');
    };

    const handleSkip = () => {
        router.replace('/(tabs)');
    };

    const isFormValid = () => {
        return selectedConditions.size > 0 || medications.trim() || allergies.trim() || familyHistory.trim();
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
                    <Text style={styles.step}>3/4</Text>
                </View>

                <Animated.View entering={FadeInDown.delay(100)}>
                    <Text style={styles.title}>Medical History</Text>
                    <Text style={styles.subtitle}>
                        This information helps us provide better health recommendations.
                    </Text>

                    <Text style={styles.sectionTitle}>Do you have any of these conditions?</Text>
                    <View style={styles.conditionsGrid}>
                        {commonConditions.map((condition, index) => (
                            <TouchableOpacity
                                key={condition.id}
                                style={[
                                    styles.conditionButton,
                                    selectedConditions.has(condition.id) && styles.conditionButtonSelected,
                                ]}
                                onPress={() => toggleCondition(condition.id)}
                            >
                                <Text style={[
                                    styles.conditionText,
                                    selectedConditions.has(condition.id) && styles.conditionTextSelected,
                                ]}>
                                    {condition.name}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Current Medications</Text>
                        <TextInput
                            style={styles.textArea}
                            placeholder="List any medications you're currently taking"
                            value={medications}
                            onChangeText={setMedications}
                            multiline
                            numberOfLines={3}
                            textAlignVertical="top"
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Allergies</Text>
                        <TextInput
                            style={styles.textArea}
                            placeholder="List any allergies you have"
                            value={allergies}
                            onChangeText={setAllergies}
                            multiline
                            numberOfLines={3}
                            textAlignVertical="top"
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Family Medical History</Text>
                        <TextInput
                            style={styles.textArea}
                            placeholder="Any significant medical conditions in your family"
                            value={familyHistory}
                            onChangeText={setFamilyHistory}
                            multiline
                            numberOfLines={3}
                            textAlignVertical="top"
                        />
                    </View>
                </Animated.View>
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={[
                        styles.continueButton,
                        !isFormValid() && styles.continueButtonDisabled,
                    ]}
                    onPress={handleContinue}
                    disabled={!isFormValid()}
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
        borderRadius: 24,
        backgroundColor: '#F8F9FA',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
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
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
        color: '#666666',
        marginBottom: 32,
    },
    sectionTitle: {
        fontSize: 18,
        fontFamily: 'Poppins-SemiBold',
        color: '#141414',
        marginBottom: 16,
    },
    conditionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginHorizontal: -6,
        marginBottom: 32,
    },
    conditionButton: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E8F2FE',
        paddingHorizontal: 16,
        paddingVertical: 12,
        margin: 6,
        minWidth: '45%',
    },
    conditionButtonSelected: {
        backgroundColor: '#F8F9FA',
        borderColor: '#34A853',
    },
    conditionText: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        color: '#666666',
        textAlign: 'center',
    },
    conditionTextSelected: {
        color: '#141414',
        fontFamily: 'Poppins-Medium',
    },
    inputGroup: {
        marginBottom: 24,
    },
    label: {
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
        color: '#141414',
        marginBottom: 8,
    },
    textArea: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E8F2FE',
        padding: 16,
        minHeight: 100,
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        color: '#141414',
    },
    footer: {
        padding: 24,
        borderTopWidth: 1,
        borderTopColor: '#F8F9FA',
    },
    continueButton: {
        backgroundColor: '#34A853',
        borderRadius: 32,
        paddingVertical: 16,
        alignItems: 'center',
        marginBottom: 16,
    },
    continueButtonDisabled: {
        backgroundColor: '#D4EDD8',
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
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
        color: '#34A853',
    },
});