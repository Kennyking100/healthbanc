import { useEffect, useState } from 'react';
import { useUserData, Goal, SelectedGoal, UserAnswer } from '@/context/UserContext';

interface UseWellnessGoalsReturn {
    // Selected goals and answers
    selectedGoals: SelectedGoal[];
    // Goal selection
    selectGoal: (goal: Goal) => Promise<void>;
    deselectGoal: (goalId: number) => Promise<void>;
    // Answer management
    saveAnswer: (goalId: number, questionId: number, optionIds: number[]) => Promise<void>;
    getAnswersForGoal: (goalId: number) => UserAnswer[];
    // Utility functions
    isGoalSelected: (goalId: number) => boolean;
    hasAnsweredQuestion: (goalId: number, questionId: number) => boolean;
    getSelectedOptionIdsForQuestion: (goalId: number, questionId: number) => number[];
    // Bulk operations
    clearAllGoals: () => Promise<void>;
}

export const useWellnessGoals = (): UseWellnessGoalsReturn => {
    const {
        userData,
        selectGoal,
        deselectGoal,
        saveGoalAnswer,
        getSelectedGoals,
        clearSelectedGoals
    } = useUserData();

    const [selectedGoals, setSelectedGoals] = useState<SelectedGoal[]>([]);

    // Keep local state in sync with userData
    useEffect(() => {
        setSelectedGoals(userData.wellnessGoals.selectedGoals);
    }, [userData.wellnessGoals.selectedGoals]);

    // Check if a goal is selected
    const isGoalSelected = (goalId: number): boolean => {
        return selectedGoals.some(goal => goal.goalId === goalId);
    };

    // Get all answers for a specific goal
    const getAnswersForGoal = (goalId: number): UserAnswer[] => {
        const goal = selectedGoals.find(g => g.goalId === goalId);
        return goal ? goal.answers : [];
    };

    // Check if a specific question has been answered for a goal
    const hasAnsweredQuestion = (goalId: number, questionId: number): boolean => {
        const goal = selectedGoals.find(g => g.goalId === goalId);
        if (!goal) return false;

        return goal.answers.some(answer => answer.questionId === questionId);
    };

    // Get selected option IDs for a specific question
    const getSelectedOptionIdsForQuestion = (goalId: number, questionId: number): number[] => {
        const goal = selectedGoals.find(g => g.goalId === goalId);
        if (!goal) return [];

        const answer = goal.answers.find(a => a.questionId === questionId);
        return answer ? answer.selectedOptionIds : [];
    };

    return {
        selectedGoals,
        selectGoal,
        deselectGoal,
        saveAnswer: saveGoalAnswer,
        getAnswersForGoal,
        isGoalSelected,
        hasAnsweredQuestion,
        getSelectedOptionIdsForQuestion,
        clearAllGoals: clearSelectedGoals,
    };
};