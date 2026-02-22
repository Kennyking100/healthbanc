import { useState, useEffect, useRef } from 'react';
import { useExpertsStore, Expert } from '@/store/expertsStore';

interface UseExpertDetailsOptions {
    expertId?: string;
    autoFetch?: boolean;
}

export const useExpertDetails = (options: UseExpertDetailsOptions = {}) => {
    const { expertId, autoFetch = false } = options;
    const { fetchExpertDetails, selectedExpert, isLoading, error } = useExpertsStore();
    const [expert, setExpert] = useState<Expert | null>(null);
    const [localLoading, setLocalLoading] = useState(false);
    const [localError, setLocalError] = useState<string | null>(null);
    const hasFetched = useRef(false);
    const currentExpertId = useRef<string | null>(null);

    // Update local expert state when selectedExpert changes
    useEffect(() => {
        if (selectedExpert) {
            setExpert(selectedExpert);
        }
    }, [selectedExpert]);

    // Fetch expert details when expertId changes
    useEffect(() => {
        if (!expertId || !autoFetch) return;

        // Only fetch if we haven't fetched this expert before or if the expertId changed
        if (hasFetched.current && currentExpertId.current === expertId) return;

        const getExpertDetails = async () => {
            try {
                setLocalLoading(true);
                setLocalError(null);
                hasFetched.current = true;
                currentExpertId.current = expertId;
                await fetchExpertDetails(expertId);
            } catch (error) {
                console.error('Failed to fetch expert details:', error);
                setLocalError(error instanceof Error ? error.message : 'Failed to fetch expert details');
            } finally {
                setLocalLoading(false);
            }
        };

        getExpertDetails();
    }, [expertId, autoFetch]);

    // Manual fetch function
    const fetchExpert = async (id: string) => {
        try {
            setLocalLoading(true);
            setLocalError(null);
            await fetchExpertDetails(id);
        } catch (error) {
            console.error('Failed to fetch expert details:', error);
            setLocalError(error instanceof Error ? error.message : 'Failed to fetch expert details');
        } finally {
            setLocalLoading(false);
        }
    };

    // Clear expert data
    const clearExpert = () => {
        setExpert(null);
        setLocalError(null);
        hasFetched.current = false;
        currentExpertId.current = null;
    };

    return {
        expert,
        isLoading: localLoading || isLoading,
        error: localError || error.experts,
        fetchExpert,
        clearExpert,
    };
}; 