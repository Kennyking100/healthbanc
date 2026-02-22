import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { useWellness } from '@/context/WellnessContext';

export default function SecondScreen() {
    const { saveLifestyleAnswer } = useWellness();
    const [selectedOptions, setSelectedOptions] = useState({});
    const [customAnswers, setCustomAnswers] = useState({});

    const handleOptionSelect = (question, option) => {
        setSelectedOptions(prev => ({ ...prev, [question.id]: option.id }));

        if (option.id !== "Others") {
            setCustomAnswers(prev => ({ ...prev, [question.id]: '' }));
            saveLifestyleAnswer(question.questionText, question.id, option.id, '');
        }
    };

    const handleCustomAnswerChange = (text, question, option) => {
        console.log("text..............................", text)
        setCustomAnswers(prev => ({ ...prev, [question.id]: text }));
        saveLifestyleAnswer(question.questionText, question.id, option.id, text);
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
            enabled
            style={{ flex: 1 }}
        >
            <View style={styles.container}>
                {questions.map((question) => {
                    const selectedOptionId = selectedOptions[question.id];
                    const customAnswer = customAnswers[question.id] || '';
                    const othersOption = question.options.find(opt => opt.id === "Others");

                    return (
                        <View key={question.id} style={styles.questionContainer}>
                            <Text style={styles.questionText}>{question.questionText}</Text>
                            <View style={styles.optionsContainer}>
                                {question.options.map((option) => (
                                    <TouchableOpacity
                                        key={option.id}
                                        style={[
                                            styles.option,
                                            selectedOptionId === option.id && styles.selectedOption,
                                        ]}
                                        onPress={() => handleOptionSelect(question, option)}
                                    >
                                        <Text style={[
                                            styles.optionText,
                                            selectedOptionId === option.id && styles.selectedOptionText,
                                        ]}>
                                            {option.optionText}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                            {selectedOptionId === "Others" && (
                                <TextInput
                                    style={styles.customInput}
                                    placeholder="Please specify..."
                                    value={customAnswer}
                                    onChangeText={(text) =>
                                        handleCustomAnswerChange(text, question, othersOption)
                                    }
                                />
                            )}
                        </View>
                    );
                })}
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
    },
    questionContainer: {
        marginBottom: 24,
    },
    questionText: {
        fontSize: 16,
        fontWeight: '500',
        marginBottom: 12,
    },
    optionsContainer: {
        gap: 8,
    },
    option: {
        padding: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E0E0E0',
    },
    selectedOption: {
        borderColor: '#4285f4',
        backgroundColor: '#E8F0FE',
    },
    optionText: {
        fontSize: 14,
    },
    selectedOptionText: {
        color: '#4285f4',
    },
    customInput: {
        marginTop: 8,
        padding: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E0E0E0',
        fontSize: 14,
    },
}); 