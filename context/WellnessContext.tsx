// context/WellnessContext.jsx
import React, { createContext, useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useGetWellnessGoals } from '@/hooks/usePersonalExperience';

const STORAGE_KEY = 'wellness_data';
const STORAGE_VERSION = 1;

interface Option {
    id: number;
    optionText: string;
}

interface Question {
    id: number;
    questionText: string;
    options: Option[];
}

interface WellnessGoal {
    id: number;
    title: string;
    questions: Question[];
}

interface WellnessInterest {
    id: number;
    name: string;
}

interface Profession {
    id: number;
    name: string;
}

interface QuestionAnswer {
    goalId: number;
    questionId: number;
    optionIds: number[];
    customAnswer?: string;
}

interface LifestyleAnswer {
    questionText: string;
    questionId: number;
    optionId: number;
    customAnswer?: string;
}

const WellnessContext = createContext<{
    selectedGoals: WellnessGoal[];
    questionAnswers: any[];
    lifestyleAnswers: any[];
    selectedInterests: any[];
    selectedProfession: any[];
    isLoading: boolean;
    selectGoal: (goal: WellnessGoal) => void;
    selectProfession: (prof: Profession) => void;
    selectInterest: (interest: WellnessInterest) => void;
    deselectGoal: (goalId: number) => void;
    deselectProfession: (profId: number) => void;
    deselectInterest: (interestId: number) => void;
    isGoalSelected: (goalId: number) => boolean;
    isInterestSelected: (interestId: number) => boolean;
    isProfessionSelected: (profId: number) => boolean;
    saveAnswer: (goalId: number, questionId: number, optionIdOrArray: number | number[], customAnswer?: string) => void;
    saveLifestyleAnswer: (questionText: string, questionId: number, optionId: number) => void;
    getAnswerForQuestion: (goalId: number, questionId: number) => number | null;
    getAnswerForLifestyleQuestion: (questionId: number) => number | null;
    getAnswersForGoal: (goalId: number) => QuestionAnswer[];
    clearAllData: () => void;
    getAllAnswersForQuestion: (goalId: number, questionId: number) => number[];
    isOptionSelected: (goalId: number, questionId: number, optionId: number) => boolean;
} | null>(null);

export const WellnessProvider = ({ children }: { children: React.ReactNode }) => {
    const [selectedGoals, setSelectedGoals] = useState<WellnessGoal[]>([]);
    const [questionAnswers, setQuestionAnswers] = useState<QuestionAnswer[]>([]);
    const [lifestyleAnswers, setLifestyleAnswer] = useState<LifestyleAnswer[]>([]);
    const [selectedInterests, setSelectedInterests] = useState<WellnessInterest[]>([]);
    const [selectedProfession, setSelectedProfession] = useState<Profession[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState<number | null>(null);
    const [hadLocalData, setHadLocalData] = useState(false);

    // Remote wellness goals (fallback and refresh)
    const { data: remoteGoals, isLoading: remoteLoading, isError: remoteError } = useGetWellnessGoals();

    // Load data on initial mount
    useEffect(() => {
        loadData();
    }, []);

    // Save data whenever it changes
    useEffect(() => {
        saveData();

    }, [selectedGoals, questionAnswers, selectedInterests, selectedProfession, lifestyleAnswers]);

    const loadData = async () => {
        try {
            setIsLoading(true);
            const jsonValue = await AsyncStorage.getItem(STORAGE_KEY);
            if (jsonValue !== null) {
                const parsedData = JSON.parse(jsonValue);
                setSelectedGoals(parsedData.selectedGoals || []);
                setQuestionAnswers(parsedData.questionAnswers || []);
                setSelectedInterests(parsedData.selectedInterests || [])
                setSelectedProfession(parsedData.selectedProfession || [])
                setLifestyleAnswer(parsedData.lifestyleAnswers || []);
                setLastUpdated(parsedData.lastUpdated ?? null);
                setHadLocalData(true);
            }
        } catch (error) {
            console.error('Failed to load wellness data', error);
        } finally {
            // If no local data, keep loading state until remote resolves
            setIsLoading(prev => (hadLocalData ? false : prev));
        }
    };

    const saveData = async () => {
        try {
            const jsonValue = JSON.stringify({
                selectedGoals,
                questionAnswers,
                selectedInterests,
                selectedProfession,
                lifestyleAnswers,
                lastUpdated: Date.now(),
                version: STORAGE_VERSION,
            });
            await AsyncStorage.setItem(STORAGE_KEY, jsonValue);
        } catch (error) {
            console.error('Failed to save wellness data', error);
        }
    };

    // Update from remote when available (stale-while-revalidate)
    useEffect(() => {
        // Only act when remote data arrives
        if (!remoteGoals) return;

        try {
            // Expecting API returns array of goals with questions/options
            const mappedGoals: WellnessGoal[] = (remoteGoals?.data ?? remoteGoals ?? []).map((g: any, idx: number) => ({
                id: Number(g.id ?? idx + 1),
                title: String(g.title ?? g.name ?? 'Goal'),
                questions: (g.questions ?? []).map((q: any, qIdx: number) => ({
                    id: Number(q.id ?? qIdx + 1),
                    questionText: String(q.questionText ?? q.text ?? 'Question'),
                    options: (q.options ?? []).map((o: any, oIdx: number) => ({
                        id: Number(o.id ?? oIdx + 1),
                        optionText: String(o.optionText ?? o.text ?? o.name ?? 'Option'),
                    })),
                })),
            }));

            // If remote has any goals, prefer it and persist
            if (mappedGoals.length > 0) {
                setSelectedGoals((prev) => {
                    // Replace if remote differs or we had none
                    return mappedGoals;
                });
                setLastUpdated(Date.now());
                setHadLocalData(true);
                // Persist updated snapshot
                AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
                    selectedGoals: mappedGoals,
                    questionAnswers,
                    selectedInterests,
                    selectedProfession,
                    lifestyleAnswers,
                    lastUpdated: Date.now(),
                    version: STORAGE_VERSION,
                })).catch(() => { /* noop */ });
            }
        } catch (e) {
            // Mapping error, ignore
            console.warn('Failed to map remote wellness goals', e);
        } finally {
            // If no local data, remote resolved now → stop loader
            if (!hadLocalData) setIsLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [remoteGoals]);

    // Stop loader if remote failed and no local
    useEffect(() => {
        if (!hadLocalData && (remoteError || !remoteLoading)) {
            setIsLoading(false);
        }
    }, [hadLocalData, remoteError, remoteLoading]);

    const selectGoal = (goal: WellnessGoal) => {
        setSelectedGoals((prev) => {
            // Check if goal already exists
            const exists = prev.some((g) => g.id === goal.id);
            if (exists) return prev;
            return [...prev, goal];
        });
    };
    const selectProfession = (prof: Profession) => {
        setSelectedProfession((prev) =>
            [prof]
        );
    };

    const selectInterest = (interest: WellnessInterest) => {
        setSelectedInterests((prev) => {
            // Check if goal already exists
            const exists = prev.some((i) => i.id === interest.id);
            if (exists) return prev;
            return [...prev, interest];
        });
    };
    const deselectInterest = (interestId: number) => {
        setSelectedInterests((prev) => prev.filter((interest) => interest.id !== interestId));
    };
    const deselectProfession = (profId: number) => {
        setSelectedProfession((prev) => prev.filter((prof) => prof.id !== profId));
    };
    const deselectGoal = (goalId: number) => {
        setSelectedGoals((prev) => prev.filter((goal) => goal.id !== goalId));

        // Also remove any answers associated with this goal
        setQuestionAnswers((prev) =>
            prev.filter((qa) => qa.goalId !== goalId)
        );
    };
    const isInterestSelected = (interestId: number) => {
        return selectedGoals.some((interest) => interest.id === interestId);
    };
    const isGoalSelected = (goalId: number) => {
        return selectedGoals.some((goal) => goal.id === goalId);
    };
    const isProfessionSelected = (profId: number) => {
        return selectedGoals.some((prof) => prof.id === profId);
    };
    const saveAnswer = (goalId: number, questionId: number, optionIdOrArray: number | number[], customAnswer?: string) => {
        setQuestionAnswers((prev) => {
            const existingIndex = prev.findIndex(
                (qa) => qa.goalId === goalId && qa.questionId === questionId
            );

            // Determine if this is a multi-select answer
            const isMultiSelect = Array.isArray(optionIdOrArray);

            // Create answer object
            const answer: QuestionAnswer = {
                goalId,
                questionId,
                optionIds: isMultiSelect ? optionIdOrArray : [optionIdOrArray],
                ...(customAnswer !== undefined ? { customAnswer } : {})
            };

            if (existingIndex >= 0) {
                const updated = [...prev];
                updated[existingIndex] = answer;
                return updated;
            } else {
                return [...prev, answer];
            }
        });
    };
    // const saveAnswer = (goalId, questionId, optionId, customAnswer) => {
    //     console.log("customAnswer", customAnswer);
    //     setQuestionAnswers((prev) => {
    //         const existingIndex = prev.findIndex(
    //             (qa) => qa.goalId === goalId && qa.questionId === questionId
    //         );

    //         // Create answer object with optionIds as an array
    //         const answer = {
    //             goalId,
    //             questionId,
    //             optionIds: Array.isArray(optionId) ? optionId : [optionId],
    //         };

    //         // Only attach customAnswer if it's defined (even if empty string)
    //         if (customAnswer !== undefined) {
    //             answer.customAnswer = customAnswer;
    //         }

    //         if (existingIndex >= 0) {
    //             const updated = [...prev];
    //             updated[existingIndex] = answer;
    //             return updated;
    //         } else {
    //             return [...prev, answer];
    //         }
    //     });
    // };


    const saveLifestyleAnswer = (questionText: string, questionId: number, optionId: number) => {
        setLifestyleAnswer((prev) => {
            // Check if this question already has an answer
            const existingIndex = prev.findIndex(
                (qa) => qa.questionText === questionText && qa.questionId === questionId
            );

            // If optionId is not "Others", set customAnswer to null
            // const finalCustomAnswer = customAnswer !== "" ? customAnswer : '';

            const newAnswer = {
                questionText,
                questionId,
                optionId,
                // ...(customAnswer !== "" ? { customAnswer } : {})
            };

            if (existingIndex >= 0) {
                // Update existing answer
                const updated = [...prev];
                updated[existingIndex] = newAnswer;
                return updated;
            } else {
                // Add new answer
                return [...prev, newAnswer];
            }
        });
    };
    // const getAnswerForQuestion = (goalId, questionId) => {
    //     return questionAnswers.find(
    //         (qa) => qa.goalId === goalId && qa.questionId === questionId
    //     )?.optionId || null;
    // };
    const getAnswerForQuestion = (goalId: number, questionId: number) => {
        const answer = questionAnswers.find(
            (qa) => qa.goalId === goalId && qa.questionId === questionId
        );

        if (!answer) return null;

        // Return the first optionId in the array for backward compatibility
        return answer?.optionIds?.[0] || null;
    };
    const getAnswersForGoal = (goalId: number) => {
        return questionAnswers.filter((qa) => qa.goalId === goalId);
    };


    const getAnswerForLifestyleQuestion = (questionId: number) => {
        return lifestyleAnswers.find(
            (qa) => qa.questionId === questionId
        )?.optionId || null;
    };



    const clearAllData = async () => {
        try {
            await AsyncStorage.removeItem(STORAGE_KEY);
            setSelectedGoals([]);
            setQuestionAnswers([]);
        } catch (error) {
            console.error('Failed to clear wellness data', error);
        }
    };
    // Add a new function to get all selected options for a question
    const getAllAnswersForQuestion = (goalId: number, questionId: number) => {
        const answer = questionAnswers.find(
            (qa) => qa.goalId === goalId && qa.questionId === questionId
        );

        if (!answer) return [];

        return answer.optionIds || [answer.optionIds?.[0]].filter(Boolean);
    };

    // Add a function to check if a specific option is selected
    const isOptionSelected = (goalId: number, questionId: number, optionId: number) => {
        const answers = getAllAnswersForQuestion(goalId, questionId);
        return answers.includes(optionId);
    };


    return (
        <WellnessContext.Provider
            value={{
                selectedGoals,
                questionAnswers,
                lifestyleAnswers,
                selectedInterests,
                selectedProfession,
                isLoading,
                selectGoal,
                selectProfession,
                selectInterest,
                deselectGoal,
                deselectProfession,
                deselectInterest,
                isGoalSelected,
                isInterestSelected,
                isProfessionSelected,
                saveAnswer,
                saveLifestyleAnswer,
                getAnswerForQuestion,
                getAnswerForLifestyleQuestion,
                getAnswersForGoal,
                clearAllData,
                getAllAnswersForQuestion,
                isOptionSelected
            }}
        >
            {children}
        </WellnessContext.Provider>
    );
};

export const useWellness = () => {
    const context = useContext(WellnessContext);
    if (context === null) {
        throw new Error('useWellness must be used within a WellnessProvider');
    }
    return context;
};