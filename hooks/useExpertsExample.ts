// Example usage of the useExperts hook

import { useExperts } from './useExperts';

// Example 1: Basic usage with auto-fetch
export const useBasicExperts = () => {
    return useExperts({
        autoFetch: true,
        autoFetchCategories: true
    });
};

// Example 2: Usage with initial filters
export const useFilteredExperts = () => {
    return useExperts({
        initialFilters: {
            category: '1', // Fitness Trainers
            rating: 4,
            sortBy: 'rating'
        },
        autoFetch: true
    });
};

// Example 3: Usage for a specific expert category
export const useFitnessExperts = () => {
    return useExperts({
        initialFilters: {
            category: '1', // Fitness Trainers
            sortBy: 'experience'
        },
        autoFetch: true
    });
};

// Example 4: Usage for search functionality
export const useExpertSearch = () => {
    const experts = useExperts({
        autoFetch: false // Don't auto-fetch, let user control when to search
    });

    const searchExperts = (query: string) => {
        experts.handleSearch(query);
    };

    return {
        ...experts,
        searchExperts
    };
};

// Example 5: Usage for booking sessions
export const useExpertBooking = () => {
    const experts = useExperts({
        autoFetch: true,
        autoFetchCategories: true
    });

    const bookExpertSession = async (
        expertId: string,
        sessionType: '30min' | '60min',
        date: string,
        time: string
    ) => {
        try {
            const session = await experts.handleBookSession(expertId, {
                sessionType,
                date,
                time
            });
            return session;
        } catch (error) {
            console.error('Failed to book session:', error);
            throw error;
        }
    };

    return {
        ...experts,
        bookExpertSession
    };
};

// Example 6: Usage for expert details
export const useExpertDetails = (expertId: string) => {
    const experts = useExperts({
        autoFetch: false
    });

    const loadExpertDetails = async () => {
        await experts.fetchExpertDetails(expertId);
    };

    return {
        ...experts,
        loadExpertDetails,
        expert: experts.getExpertById(expertId)
    };
};

// Example 7: Usage for session management
export const useSessionManagement = () => {
    const experts = useExperts({
        autoFetch: false
    });

    const loadSessions = async () => {
        await experts.fetchSessions();
    };

    const cancelExpertSession = async (sessionId: string) => {
        try {
            await experts.cancelSession(sessionId);
        } catch (error) {
            console.error('Failed to cancel session:', error);
            throw error;
        }
    };

    return {
        ...experts,
        loadSessions,
        cancelExpertSession
    };
};

// Example 8: Usage for fetching experts by category
export const useExpertsByCategory = (categoryId: string) => {
    const experts = useExperts({
        autoFetch: false
    });

    const loadExpertsByCategory = async (page = 1) => {
        await experts.fetchExpertsByCategory(categoryId, page);
    };

    const refreshCategoryExperts = async () => {
        await experts.refreshExpertsByCategory(categoryId);
    };

    return {
        ...experts,
        loadExpertsByCategory,
        refreshCategoryExperts
    };
};

// Example 9: Usage for fitness trainers specifically
export const useFitnessTrainers = () => {
    return useExpertsByCategory('1'); // Assuming '1' is the fitness trainers category ID
};

// Example 10: Usage for dieticians specifically
export const useDieticians = () => {
    return useExpertsByCategory('2'); // Assuming '2' is the dieticians category ID
};

// Example 11: Usage for mental health experts specifically
export const useMentalHealthExperts = () => {
    return useExpertsByCategory('3'); // Assuming '3' is the mental health category ID
}; 