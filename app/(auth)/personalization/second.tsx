import React, { useEffect, useState, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Dimensions,
    TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import CircularProgress from '@/components/CircularProgress';
import { useLocalSearchParams } from 'expo-router';
import Header from '@/components/ui/header';
import { useWellnessGoals } from '@/hooks/useWellnessGoals';
import { useWellness } from '@/context/WellnessContext';
import { getSecondPosition, setSecondPosition, setLastStep } from '@/utils/personalizationProgress';
import { useUserDataStore } from '@/store/userDataStore';

interface Question {
    id: number;
    questionText: string;
    type?: 'single' | 'multi';
    allowMultiple?: boolean;
    options: Array<{
        id: number;
        optionText: string;
    }>;
}

interface Goal {
    id: number;
    title: string;
    questions: Question[];
}

const { width } = Dimensions.get('window');

export default function LifestyleScreen() {
    const [answers, setAnswers] = useState<Record<string, number>>({});
    const [activeGoalIndex, setActiveGoalIndex] = useState(0);
    // const [progress, setProgress] = useState(0.3);
    // const { selectedGoals } = useLocalSearchParams();
    const [groupedQuestions, setGroupedQuestions] = useState<Goal[]>([]);
    const tabScrollViewRef = useRef<ScrollView>(null);
    const [currentGoalIndex, setCurrentGoalIndex] = useState(0);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [progress, setProgress] = useState(0.3); // Start at 0.3 since we're on page 2
    const [otherInputs, setOtherInputs] = useState<Record<string, string>>({});
    const [multiSelectAnswers, setMultiSelectAnswers] = useState<Record<string, number[]>>({});

    // const {
    //     completeOnboardingStep,
    // } = useUserDataStore(state => ({
    //     completeOnboardingStep: state.completeOnboardingStep,
    // }));
    // Get the current goal and question

    // const {
    //     selectGoal,
    //     deselectGoal,
    //     isGoalSelected,
    //     selectedGoals: goalsseleced
    // } = useWellnessGoals();
    const {
        selectedGoals,
        isLoading,
        saveAnswer,
        getAnswerForQuestion,
        questionAnswers,
        isOptionSelected
    } = useWellness();
    // console.log('selectedGoals', selectedGoals[0].questions[1])
    // Parse JSON safely
    useEffect(() => {
        if (selectedGoals) {
            try {
                // const parsedGoals = JSON.parse(selectedGoals as string);
                console.log('parsed', selectedGoals)
                setGroupedQuestions(selectedGoals);
            } catch (error) {
                console.error('Error parsing goals:', error);
                setGroupedQuestions([]);
            }
        }
    }, [selectedGoals]);

    // Hydrate local UI selection state from persisted answers
    useEffect(() => {
        if (!Array.isArray(questionAnswers)) return;
        const initAnswers: Record<string, number> = {};
        const initMulti: Record<string, number[]> = {};
        const initOthers: Record<string, string> = {};

        // Map to know which questions are multi-select
        const multiMap = new Set<string>();
        (selectedGoals || []).forEach((g: any) => {
            (g.questions || []).forEach((q: any) => {
                if (q?.allowMultiple) multiMap.add(`${g.id}_${q.id}`);
            });
        });

        questionAnswers.forEach((ans: any) => {
            const key = `${ans.goalId}_${ans.questionId}`;
            if (Array.isArray(ans.optionIds)) {
                if (multiMap.has(key)) {
                    initMulti[key] = ans.optionIds as number[];
                } else if (ans.optionIds.length >= 1) {
                    initAnswers[key] = ans.optionIds[0] as number;
                }
            }
            if (typeof ans.customAnswer === 'string') {
                initOthers[key] = ans.customAnswer;
            }
        });

        // Merge with any existing UI state
        setAnswers(prev => ({ ...initAnswers, ...prev }));
        setMultiSelectAnswers(prev => ({ ...initMulti, ...prev }));
        setOtherInputs(prev => ({ ...initOthers, ...prev }));
    }, [questionAnswers, selectedGoals]);

    // Restore saved position on mount
    useEffect(() => {
        (async () => {
            const pos = await getSecondPosition();
            if (pos) {
                setCurrentGoalIndex(pos.goalIndex);
                setCurrentQuestionIndex(pos.questionIndex);
            }
        })();
    }, []);
    const currentGoal = selectedGoals[currentGoalIndex] || null;
    const currentQuestion = currentGoal?.questions?.[currentQuestionIndex] || null;

    // Calculate total questions for progress bar
    const totalQuestions = selectedGoals.reduce(
        (acc, goal) => acc + (goal.questions?.length || 0),
        0
    );
    // Calculate current question number overall
    const calculateCurrentQuestionNumber = () => {
        let questionNum = 0;
        for (let i = 0; i < currentGoalIndex; i++) {
            questionNum += selectedGoals[i].questions?.length || 0;
        }
        questionNum += currentQuestionIndex + 1;
        return questionNum;
    };
    // Update progress whenever we change questions
    useEffect(() => {
        if (totalQuestions > 0) {
            const currentNumber = calculateCurrentQuestionNumber();
            setProgress(0.3 + (0.1 * (currentNumber / totalQuestions)));
        }
    }, [currentGoalIndex, currentQuestionIndex]);

    // Persist current position and last step on change
    useEffect(() => {
        setSecondPosition(currentGoalIndex, currentQuestionIndex);
        setLastStep('/personalization/second');
    }, [currentGoalIndex, currentQuestionIndex]);
    // Get previously selected answer for current question
    const getSelectedOption = () => {
        if (!currentGoal || !currentQuestion) return null;

        return getAnswerForQuestion(currentGoal.id, currentQuestion.id);
    };


    // Handle selecting an answer
    // const handleSelectAnswer = (optionId) => {
    //     if (!currentGoal || !currentQuestion) return;

    //     // Save the answer
    //     saveAnswer(currentGoal.id, currentQuestion.id, optionId, otherInputs[`${currentGoal.id}_${currentQuestion.id}`]);

    //     // Move to next question or goal
    //     moveToNextQuestion();
    // };
    const handleSelectAnswer = (optionId: number) => {
        if (!currentGoal || !currentQuestion) return;

        // Get the current selected option
        const selectedOption = currentQuestion.options.find(opt => opt.id === optionId);
        const isOther = selectedOption && ['others', 'other'].includes(selectedOption.optionText.toLowerCase());

        // Save the answer with other input if applicable
        const otherInput = isOther ? otherInputs[`${currentGoal.id}_${currentQuestion.id}`] : undefined;

        // Save the answer
        saveAnswer(currentGoal.id, currentQuestion.id, optionId, otherInput);

        // Only move to next question if this is not an "Other" option without input
        if (!isOther || (isOther && otherInput)) {
            moveToNextQuestion();
        }
    };
    const moveToNextQuestion = () => {
        // Check if we have more questions in current goal
        if (currentQuestionIndex < (currentGoal?.questions?.length - 1)) {
            setCurrentQuestionIndex(currentQuestionIndex + 1);
        }
        // Check if we have more goals
        else if (currentGoalIndex < selectedGoals.length - 1) {
            setCurrentGoalIndex(currentGoalIndex + 1);
            setCurrentQuestionIndex(0);
        }
        // We're done with all questions
        else {
            // handleComplete();
        }
    };

    const handleSkip = () => {
        router.replace('/(tabs)');
    };
    // Scroll tab into view when activeGoalIndex changes
    useEffect(() => {
        if (tabScrollViewRef.current && groupedQuestions.length > 0) {
            // Calculate the position to scroll to
            // This is a rough estimate - you may need to adjust this calculation
            const tabWidth = 120; // estimated average tab width
            const position = activeGoalIndex * tabWidth;

            tabScrollViewRef.current.scrollTo({
                x: position - width / 4, // Center it somewhat
                animated: true
            });
        }
    }, [activeGoalIndex]);

    // const handleAnswer = (questionKey: string, optionId: number) => {
    //     setAnswers(prev => ({
    //         ...prev,
    //         [questionKey]: optionId,
    //     }));
    // };
    const handleMultiSelectAnswer = (questionKey: string, optionId: number, isOther = false) => {
        const [goalIdStr, questionIdStr] = questionKey.split('_');
        const goalId = parseInt(goalIdStr);
        const questionId = parseInt(questionIdStr);

        setMultiSelectAnswers(prev => {
            const currentSelections = prev[questionKey] || [];
            let newSelections;

            // If already selected, remove it
            if (currentSelections.includes(optionId)) {
                newSelections = currentSelections.filter(id => id !== optionId);

                // If this was an "Other" option being deselected, clear the other input
                if (isOther) {
                    setOtherInputs(prevInputs => {
                        const updated = { ...prevInputs };
                        delete updated[questionKey];
                        return updated;
                    });
                }
            } else {
                // Add the selection
                newSelections = [...currentSelections, optionId];
            }

            // Save the multi-select answers
            saveAnswer(goalId, questionId, newSelections,
                isOther ? otherInputs[questionKey] : undefined);

            return {
                ...prev,
                [questionKey]: newSelections
            };
        });
    };

    // Function to check if an option is selected in multi-select mode
    const isOptionSelectedInMultiSelect = (questionKey: string, optionId: number) => {
        return multiSelectAnswers[questionKey]?.includes(optionId) || false;
    };



    // const handleAnswer = (questionKey, optionId, isOther = false) => {
    //     const [goalIdStr, questionIdStr] = questionKey.split('_');
    //     const goalId = parseInt(goalIdStr);
    //     const questionId = parseInt(questionIdStr);

    //     // If this is an "Other" option, just update the state but don't proceed
    //     if (isOther) {
    //         setAnswers(prev => ({
    //             ...prev,
    //             [questionKey]: optionId,
    //         }));
    //         return;
    //     }

    //     // Otherwise, save answer and move to next question
    //     setAnswers(prev => ({
    //         ...prev,
    //         [questionKey]: optionId,
    //     }));

    //     // Clear any "other" input if selecting a non-other option
    //     setOtherInputs(prev => {
    //         const updated = { ...prev };
    //         delete updated[questionKey];
    //         return updated;
    //     });
    // };

    // Updated handleFullAnswer function to properly handle "other" inputs
    const handleFullAnswer = (questionKey: string, optionId: number, isOther = false) => {
        const [goalIdStr, questionIdStr] = questionKey.split('_');
        const goalId = parseInt(goalIdStr);
        const questionId = parseInt(questionIdStr);

        // Update the UI state
        setAnswers(prev => ({
            ...prev,
            [questionKey]: optionId,
        }));

        // If this is an "Other" option but no input has been provided yet
        if (isOther && !otherInputs[questionKey]) {
            // Don't proceed to next question yet - wait for input
            return;
        }

        // Save the answer with any other input
        const otherInput = isOther ? otherInputs[questionKey] : undefined;
        saveAnswer(goalId, questionId, optionId, otherInput);

        // Move to next question
        moveToNextQuestion();
    };

    // Add a function to handle "Other" input submission
    const handleOtherInputSubmit = (questionKey: string) => {
        const [goalIdStr, questionIdStr] = questionKey.split('_');
        const goalId = parseInt(goalIdStr);
        const questionId = parseInt(questionIdStr);
        const optionId = answers[questionKey];

        if (optionId && otherInputs[questionKey]) {
            // Save the answer with the other input
            saveAnswer(goalId, questionId, optionId, otherInputs[questionKey]);
            moveToNextQuestion();
        }
    };
    // const handleAnswer = (questionKey: string, optionId: number, isOther = false) => {
    //     setAnswers(prev => ({
    //         ...prev,
    //         [questionKey]: optionId,
    //     }));

    //     if (!isOther) {
    //         setOtherInputs(prev => {
    //             const updated = { ...prev };
    //             delete updated[questionKey]; // Clear if previously entered
    //             return updated;
    //         });
    //     }
    // };
    // const handleFullAnswer = (questionKey: string, optionId: number, isOther = false) => {
    //     setAnswers(prev => ({
    //         ...prev,
    //         [questionKey]: optionId,
    //     }));

    //     if (!isOther) {
    //         setOtherInputs(prev => {
    //             const updated = { ...prev };
    //             delete updated[questionKey];
    //             return updated;
    //         });
    //     }

    //     const [goalIdStr, questionIdStr] = questionKey.split('_');
    //     const goalId = parseInt(goalIdStr);
    //     const questionId = parseInt(questionIdStr);

    //     saveAnswer(goalId, questionId, optionId, otherInputs[`${goalId}_${questionId}`]);
    //     moveToNextQuestion();
    // };

    const isCurrentGoalCompleted = () => {
        console.log('groupedQuestions', groupedQuestions)
        if (!groupedQuestions[activeGoalIndex]) return false;
        console.log('groupedQuestions[activeGoalIndex]', groupedQuestions[activeGoalIndex])
        return groupedQuestions[activeGoalIndex].questions.every((q: Question) => {
            const questionKey = `${groupedQuestions[activeGoalIndex].id}_${q.id}`;
            console.log('q', q)
            // For multi-select questions, check if at least one option is selected
            if (q.allowMultiple) {
                return (multiSelectAnswers[questionKey]?.length || 0) > 0;
            }

            // For single-select questions
            return answers[questionKey] !== undefined;
        });
    };

    const isAllAnswered = groupedQuestions.every(goal =>
        goal.questions.every((q: Question) => answers[`${goal.id}_${q.id}`] !== undefined)
    );
    const handleNextGoal = () => {
        if (activeGoalIndex < groupedQuestions.length - 1) {
            setActiveGoalIndex(activeGoalIndex + 1);

            // Calculate new progress based on completed goals
            const newProgress = (activeGoalIndex + 2) / (groupedQuestions.length + 1);
            setProgress(Math.min(0.9, Math.max(0.3, newProgress))); // Keep between 0.3 and 0.9
        } else {
            // If this is the last goal, handle continue
            handleContinue();
        }
    };

    const handlePrevGoal = () => {
        if (activeGoalIndex > 0) {
            setActiveGoalIndex(activeGoalIndex - 1);

            // Calculate new progress based on active goal index
            const newProgress = (activeGoalIndex) / (groupedQuestions.length + 1);
            setProgress(Math.min(0.9, Math.max(0.3, newProgress))); // Keep between 0.3 and 0.9
        }
    };

    const handleContinue = () => {
        console.log('answers', answers)
        // completeOnboardingStep('step-2');
        router.push('/personalization/fifth');
    };



    const handleTabPress = (index: number) => {
        setActiveGoalIndex(index);
        // Update progress when tab is pressed
        const newProgress = (index + 1) / (groupedQuestions.length + 1);
        setProgress(Math.min(0.9, Math.max(0.3, newProgress)));
    };
    const MultiSelectOptionButton = ({ question, option, goalId }: { question: any; option: any; goalId: number }) => {
        const questionKey = `${goalId}_${question.id}`;
        const isSelected = isOptionSelected(goalId, question.id, option.id) || isOptionSelectedInMultiSelect(questionKey, option.id);
        const isOther = ['others', 'other'].includes(option.optionText.toLowerCase());

        return (
            <View key={option.id}>
                <TouchableOpacity
                    style={[
                        styles.optionButton,
                        isSelected && styles.optionButtonSelected,
                    ]}
                    onPress={() => {
                        handleMultiSelectAnswer(questionKey, option.id, isOther);
                    }}
                >
                    <View
                        style={[
                            styles.checkbox,
                            isSelected && styles.checkboxSelected,
                        ]}
                    >
                        {isSelected && <View style={styles.checkboxInner} />}
                    </View>
                    <Text
                        style={[
                            styles.optionText,
                            isSelected && styles.optionTextSelected,
                        ]}
                        numberOfLines={0}
                        adjustsFontSizeToFit={false}
                    >
                        {option.optionText}
                    </Text>
                </TouchableOpacity>

                {/* Show TextInput if "Others" is selected */}
                {isOther && isSelected && (
                    <View style={{ paddingHorizontal: 12, marginTop: 8 }}>
                        <TextInput
                            style={styles.otherInput}
                            placeholder="Please specify"
                            value={otherInputs[questionKey] || ''}
                            onChangeText={(text) => {
                                setOtherInputs(prev => ({
                                    ...prev,
                                    [questionKey]: text,
                                }));

                                // Update the answer with the new text
                                const currentSelections = multiSelectAnswers[questionKey] || [];
                                saveAnswer(goalId, question.id, currentSelections, text);
                            }}
                        />
                    </View>
                )}
            </View>
        );
    };

    // Add this new function to sort options
    const sortOptions = (options: any[]) => {
        return [...options].sort((a, b) => {
            const aIsOther = ['others', 'other'].includes(a.optionText.toLowerCase());
            const bIsOther = ['others', 'other'].includes(b.optionText.toLowerCase());

            if (aIsOther && !bIsOther) return 1;  // Move 'other' to end
            if (!aIsOther && bIsOther) return -1; // Keep non-other at start
            return 0; // Maintain original order for non-other options
        });
    };

    return (
        <SafeAreaView style={styles.container}>

            <Header

                title='Personalise'
            />

            <View style={styles.tabContainerWrapper}>


                <ScrollView
                    ref={tabScrollViewRef}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.tabContainer}
                >

                    {groupedQuestions.map((goal, index) => (
                        <TouchableOpacity
                            key={goal.id}
                            style={[
                                styles.tabButton,
                                activeGoalIndex === index && styles.activeTabButton
                            ]}
                            onPress={() => { handleTabPress(index) }}
                        >
                            <Text
                                style={[
                                    styles.tabText,
                                    activeGoalIndex === index && styles.activeTabText
                                ]}
                                numberOfLines={1}
                            >
                                {goal.title}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                {/* Add navigation indicators for tabs if needed */}
                {/* {groupedQuestions.length > 3 && (
                    <View style={styles.tabIndicators}>
                        <Text style={styles.tabIndicatorText}>
                            {activeGoalIndex + 1}/{groupedQuestions.length}
                        </Text>
                    </View>
                )} */}
            </View>
            <View style={{
                paddingHorizontal: 24,
            }}>            <View style={styles.progress}>
                    <CircularProgress
                        num={2}
                        progress={progress}
                    />
                </View>
            </View>
            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>


                {groupedQuestions?.length > 0 && activeGoalIndex < groupedQuestions.length && (
                    <Animated.View
                        key={groupedQuestions[activeGoalIndex].id}
                        entering={FadeInDown.delay(100)}
                        style={{ marginBottom: 40 }}
                    >
                        {/* <Text style={styles.goalTitle}>
                            {groupedQuestions[activeGoalIndex].title}
                        </Text> */}

                        {groupedQuestions[activeGoalIndex].questions.map((question: Question) => (
                            <View key={question.id} style={styles.questionContainer}>
                                <Text style={styles.questionTitle}>{question.questionText}</Text>

                                {question.allowMultiple ? (
                                    // Render multi-select options with sorting
                                    sortOptions(question.options).map((option) => (
                                        <MultiSelectOptionButton
                                            key={option.id}
                                            question={question}
                                            option={option}
                                            goalId={groupedQuestions[activeGoalIndex].id}
                                        />
                                    ))
                                ) : (
                                    // Render single-select options with sorting
                                    sortOptions(question.options).map((option) => {
                                        const questionKey = `${groupedQuestions[activeGoalIndex].id}_${question.id}`;
                                        const isSelected = answers[questionKey] === option.id;
                                        const isOther = ['others', 'other'].includes(option.optionText.toLowerCase());
                                        return (
                                            <View key={option.id}>

                                                <TouchableOpacity
                                                    key={option.id}
                                                    style={[
                                                        styles.optionButton,
                                                        answers[`${groupedQuestions[activeGoalIndex].id}_${question.id}`] === option.id &&
                                                        styles.optionButtonSelected,
                                                    ]}
                                                    onPress={() => {
                                                        handleFullAnswer(`${groupedQuestions[activeGoalIndex].id}_${question.id}`, option.id, isOther);

                                                    }
                                                    }
                                                >
                                                    <View
                                                        style={[
                                                            styles.radio,
                                                            answers[`${groupedQuestions[activeGoalIndex].id}_${question.id}`] === option.id &&
                                                            styles.radioSelected,
                                                        ]}
                                                    >
                                                        {answers[`${groupedQuestions[activeGoalIndex].id}_${question.id}`] === option.id && (
                                                            <View style={styles.radioInner} />
                                                        )}
                                                    </View>


                                                    <Text
                                                        style={[
                                                            styles.optionText, answers[`${groupedQuestions[activeGoalIndex].id}_${question.id}`] === option.id &&
                                                            styles.optionTextSelected,
                                                            isSelected && styles.optionTextSelected,
                                                        ]}
                                                        numberOfLines={0}
                                                        adjustsFontSizeToFit={false}
                                                    >
                                                        {option.optionText}
                                                    </Text>
                                                </TouchableOpacity>
                                                {/* Show TextInput if "Others" is selected */}
                                                {isOther && isSelected && (
                                                    <View style={{ paddingHorizontal: 12, marginTop: 8 }}>
                                                        <TextInput
                                                            style={{
                                                                borderWidth: 1,
                                                                borderColor: '#ccc',
                                                                borderRadius: 8,
                                                                padding: 20,
                                                                fontFamily: 'Poppins',
                                                                marginBottom: 10
                                                            }}
                                                            placeholder="Please specify"
                                                            value={otherInputs[questionKey] || ''}
                                                            onChangeText={(text) => {
                                                                setOtherInputs(prev => ({
                                                                    ...prev,
                                                                    [questionKey]: text,
                                                                }));

                                                                // Immediately save the answer when typing
                                                                if (text) {
                                                                    saveAnswer(currentGoal.id, question.id, option.id, text);
                                                                }
                                                            }}
                                                            onEndEditing={() => handleOtherInputSubmit(questionKey)}
                                                            returnKeyType="done"
                                                            onSubmitEditing={() => handleOtherInputSubmit(questionKey)}
                                                        />
                                                        {/* <TouchableOpacity
                                                        style={{
                                                            backgroundColor: '#4285FA',
                                                            borderRadius: 8,
                                                            padding: 12,
                                                            alignItems: 'center',
                                                            marginTop: 4
                                                        }}
                                                        onPress={() => handleOtherInputSubmit(questionKey)}
                                                    >
                                                        <Text style={{ color: '#FFFFFF', fontFamily: 'Poppins-Medium' }}>Continue</Text>
                                                    </TouchableOpacity> */}
                                                    </View>
                                                )}                                      </View>

                                        )
                                    }))}
                            </View>
                        ))}
                    </Animated.View>
                )}
            </ScrollView>

            <View style={styles.navigationButtons}>
                {activeGoalIndex > 0 ? (
                    <TouchableOpacity
                        style={styles.prevButton}
                        onPress={handlePrevGoal}
                    >
                        <ChevronLeft color="#4285FA" size={20} />
                        <Text style={styles.prevButtonText}>Previous</Text>
                    </TouchableOpacity>
                ) : (
                    <View style={styles.buttonPlaceholder} />
                )}

                {activeGoalIndex < groupedQuestions.length - 1 ? (
                    <TouchableOpacity
                        style={[
                            styles.nextButton,
                            !isCurrentGoalCompleted() && styles.buttonDisabled
                        ]}
                        onPress={handleNextGoal}
                        disabled={!isCurrentGoalCompleted()}
                    >
                        <Text style={styles.nextButtonText}>Next</Text>
                        <ChevronRight color="#FFFFFF" size={20} />
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity
                        style={[
                            styles.continueButton,
                            !isAllAnswered && styles.buttonDisabled
                        ]}
                        onPress={handleContinue}
                        disabled={!isAllAnswered}
                    >
                        <Text
                            style={styles.continueButtonText}
                            numberOfLines={1}
                            ellipsizeMode="clip"
                            adjustsFontSizeToFit
                        >
                            Save & Continue
                        </Text>
                    </TouchableOpacity>
                )}
            </View>

            <View style={styles.footer}>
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
    tabContainerWrapper: {
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F8F9FA',
    },
    tabContainer: {
        paddingHorizontal: 16,
    },
    tabButton: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        marginRight: 12,
        borderRadius: 20,
        backgroundColor: '#F8F9FA',
        minWidth: 100,
        alignItems: 'center',
    },
    activeTabButton: {
        backgroundColor: '#E8F2FE',
    },
    tabText: {
        fontSize: 14,
        fontFamily: 'Poppins',
        color: '#666666',
    },
    activeTabText: {
        color: '#4285FA',
        fontFamily: 'Poppins-Medium',
    },
    tabIndicators: {
        flexDirection: 'row',
        justifyContent: 'center',
        paddingTop: 8,
    },
    tabIndicatorText: {
        fontSize: 12,
        color: '#666666',
        fontFamily: 'Poppins',
    },
    content: {
        flex: 1,
        paddingVertical: 10,
        padding: 24,
    },
    progress: {
        width: 30,
        height: 48,
        marginLeft: 5,
        marginBottom: 18,
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'row',

    },
    goalTitle: {
        fontSize: 18,
        fontFamily: 'Poppins-SemiBold',
        color: '#141414',
        marginBottom: 12,
    },
    questionContainer: {
        marginBottom: 32,
    },
    questionTitle: {
        fontSize: 16,
        fontFamily: 'Poppins',
        color: '#141414',
        fontWeight: '600',
        lineHeight: 24,
        marginBottom: 16,
    },
    optionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E8F2FE',
        marginBottom: 12,

    },
    optionButtonSelected: {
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
    optionText: {
        fontSize: 14,
        fontFamily: 'Poppins',
        color: '#666666',
        fontWeight: '400',
        lineHeight: 20,
        flex: 1,
        flexWrap: 'wrap',
    },
    optionTextSelected: {
        color: '#141414',
        fontFamily: 'Poppins-Medium',
    },
    navigationButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingTop: 16,
    },
    buttonPlaceholder: {
        flex: 1,
        marginRight: 8,
    },
    prevButton: {
        backgroundColor: '#F8F9FA',
        borderRadius: 32,
        paddingVertical: 14,
        paddingHorizontal: 20,
        alignItems: 'center',
        flex: 1,
        marginRight: 8,
        flexDirection: 'row',
        justifyContent: 'center',
    },
    prevButtonText: {
        fontSize: 16,
        fontFamily: 'Poppins',
        color: '#4285FA',
        fontWeight: '500',
        marginLeft: 4,
    },
    nextButton: {
        backgroundColor: '#4285FA',
        borderRadius: 32,
        paddingVertical: 14,
        paddingHorizontal: 20,
        alignItems: 'center',
        flex: 1,
        marginLeft: 8,
        flexDirection: 'row',
        justifyContent: 'center',
    },
    nextButtonText: {
        fontSize: 16,
        fontFamily: 'Poppins',
        color: '#FFFFFF',
        fontWeight: '500',
        marginRight: 4,
    },
    continueButton: {
        backgroundColor: '#0F4BFF',
        borderRadius: 32,
        paddingVertical: 16,
        paddingHorizontal: 24,
        alignItems: 'center',
        flex: 1,
        marginLeft: 8,
    },
    buttonDisabled: {
        backgroundColor: '#E0E0E0',
    },
    continueButtonText: {
        fontSize: 15,
        fontFamily: 'Poppins',
        color: '#FFFFFF',
        fontWeight: '500',
    },
    footer: {
        padding: 16,
        alignItems: 'center',
    },
    skipButton: {
        paddingVertical: 8,
    },
    skipButtonText: {
        fontSize: 14,
        fontFamily: 'Poppins',
        color: '#4285FA',
        fontWeight: '500',
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 4, // Square with rounded corners for checkbox
        borderWidth: 2,
        borderColor: '#E8F2FE',
        marginRight: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkboxSelected: {
        borderColor: '#34A853',
    },
    checkboxInner: {
        width: 12,
        height: 12,
        borderRadius: 2,
        backgroundColor: '#34A853',
    },
    doneButton: {
        backgroundColor: '#4285FA',
        borderRadius: 32,
        paddingVertical: 14,
        paddingHorizontal: 20,
        alignItems: 'center',
        marginTop: 16,
        flexDirection: 'row',
        justifyContent: 'center',
    },
    doneButtonText: {
        fontSize: 16,
        fontFamily: 'Poppins',
        color: '#FFFFFF',
        fontWeight: '500',
    },
    otherInput: {
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 8,
        padding: 12,
        fontFamily: 'Poppins',
        marginBottom: 10
    },

});