import { useCallback, useEffect, useRef, useMemo } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useExpertsStore, Expert, ExpertCategory, ExpertSession, ExpertFilters } from '@/store/expertsStore';

interface UseExpertsOptions {
    initialFilters?: ExpertFilters;
    autoFetch?: boolean;
    autoFetchCategories?: boolean;
}

export const useExperts = (options: UseExpertsOptions = {}) => {
    const params = useLocalSearchParams();
    const selectedCategoryId = typeof params.category === 'string' ? params.category : 'all';
    const {
        expertsByCategory,
        categories,
        sessions,
        stats,
        filters,
        pagination,
        isLoading,
        error,
        selectedExpert,
        setFilters,
        clearFilters,
        fetchExperts,
        fetchExpertsByCategory,
        fetchNextPage,
        refreshExperts,
        refreshExpertsByCategory,
        fetchCategories,
        fetchExpertDetails,
        fetchSessions,
        bookSession,
        cancelSession,
        toggleFavorite,
        setSelectedExpert,
        resetExperts,
        clearError
    } = useExpertsStore();

    const initialized = useRef(false);
    const initialFiltersApplied = useRef(false);

    // Initialize experts data
    useEffect(() => {
        if (!categories || (initialized.current && categories.length > 0)) return;
        initialized.current = true;

        const initializeExperts = async () => {
            try {
                // Fetch categories if autoFetchCategories is true and categories are empty
                if (options.autoFetchCategories && (!categories || categories.length === 0)) {
                    await fetchCategories();
                }

                // Apply initial filters if provided and not already applied
                if (options.initialFilters && !initialFiltersApplied.current) {
                    initialFiltersApplied.current = true;
                    setFilters(options.initialFilters);
                }
                // Fetch initial experts if autoFetch is true and no initial filters
                else if (options.autoFetch && !options.initialFilters) {
                    await fetchExperts(1);
                }
            } catch (error) {
                console.error('Failed to initialize experts:', error);
            }
        };

        initializeExperts();
    }, [fetchCategories, options.initialFilters, options.autoFetch, options.autoFetchCategories, setFilters, fetchExperts, categories]);

    // Handle search with debounce
    const searchTimeout = useRef<NodeJS.Timeout | null>(null);
    const handleSearch = useCallback((query: string) => {
        if (searchTimeout.current) {
            clearTimeout(searchTimeout.current);
        }
        searchTimeout.current = setTimeout(() => {
            setFilters({ searchQuery: query });
        }, 500);
    }, [setFilters]);

    // Handle category filter
    const handleCategoryFilter = useCallback((category: string | undefined) => {
        setFilters({ category });
    }, [setFilters]);

    // Handle price range filter
    const handlePriceRange = useCallback((min: number, max: number) => {
        setFilters({ priceRange: { min, max } });
    }, [setFilters]);

    // Handle rating filter
    const handleRatingFilter = useCallback((rating: number) => {
        setFilters({ rating });
    }, [setFilters]);

    // Handle sorting
    const handleSort = useCallback((sortBy: 'rating' | 'experience' | 'price_low' | 'price_high' | 'name') => {
        setFilters({ sortBy });
    }, [setFilters]);

    // Handle specialization filter
    const handleSpecializationFilter = useCallback((specializations: string[]) => {
        setFilters({ specializations });
    }, [setFilters]);

    // Handle availability filter
    const handleAvailabilityFilter = useCallback((availability: string[]) => {
        setFilters({ availability });
    }, [setFilters]);

    // Select the correct experts array for the current category or 'all'
    const experts = useMemo(() => {
        return expertsByCategory[selectedCategoryId] || [];
    }, [expertsByCategory, selectedCategoryId]);

    // Get filtered categories with expert count - memoized
    const categoriesWithCount = useMemo(() => {
        const expertCounts = Object.values(expertsByCategory).flat().reduce((acc: Record<string, number>, expert: Expert) => {
            if (expert.category) {
                acc[expert.category] = (acc[expert.category] || 0) + 1;
            }
            return acc;
        }, {} as Record<string, number>);

        return categories.map(category => ({
            ...category,
            expertCount: expertCounts[category.title] || 0
        }));
    }, [categories, expertsByCategory]);

    // Get price range - memoized
    const priceRange = useMemo(() => {
        if (experts.length === 0) return { min: 0, max: 0 };

        return experts.reduce(
            (acc: { min: number; max: number }, expert: Expert) => {
                if (expert.pricing) {
                    return {
                        min: Math.min(acc.min, expert.pricing.session30min),
                        max: Math.max(acc.max, expert.pricing.session60min)
                    };
                }
                return acc;
            },
            { min: Infinity, max: -Infinity }
        );
    }, [experts]);

    // Get available specializations - memoized
    const availableSpecializations = useMemo(() => {
        const specializations = new Set<string>();
        experts.forEach((expert: Expert) => {
            if (Array.isArray(expert.specializations)) {
                expert.specializations.forEach((spec: string) => specializations.add(spec));
            }
        });
        return Array.from(specializations).sort();
    }, [experts]);

    // Get available languages - memoized
    const availableLanguages = useMemo(() => {
        const languages = new Set<string>();
        experts.forEach((expert: Expert) => {
            if (Array.isArray(expert.languages)) {
                expert.languages.forEach((lang: string) => languages.add(lang));
            }
        });
        return Array.from(languages).sort();
    }, [experts]);

    // Filter experts by current filters - memoized
    const filteredExperts = useMemo(() => {
        let filtered = experts;

        if (filters.category) {
            filtered = filtered.filter((expert: Expert) => expert.categoryId === filters.category);
        }

        if (filters.searchQuery) {
            const query = filters.searchQuery.toLowerCase();
            filtered = filtered.filter((expert: Expert) =>
                expert.name.toLowerCase().includes(query) ||
                expert.title.toLowerCase().includes(query) ||
                expert.description.toLowerCase().includes(query) ||
                expert.specializations.some((spec: string) => spec.toLowerCase().includes(query))
            );
        }

        if (filters.rating) {
            filtered = filtered.filter((expert: Expert) => expert.rating >= filters.rating!);
        }

        if (filters.priceRange) {
            filtered = filtered.filter((expert: Expert) =>
                expert.pricing &&
                expert.pricing.session30min >= filters.priceRange!.min &&
                expert.pricing.session60min <= filters.priceRange!.max
            );
        }

        if (filters.specializations && filters.specializations.length > 0) {
            filtered = filtered.filter((expert: Expert) =>
                filters.specializations!.some((spec: string) => expert.specializations.includes(spec))
            );
        }

        if (filters.availability && filters.availability.length > 0) {
            filtered = filtered.filter((expert: Expert) =>
                filters.availability!.some((day: string) => expert.availability.days.includes(day))
            );
        }

        // Apply sorting
        if (filters.sortBy) {
            filtered = [...filtered].sort((a: Expert, b: Expert) => {
                switch (filters.sortBy) {
                    case 'rating':
                        return b.rating - a.rating;
                    case 'experience':
                        return b.experience - a.experience;
                    case 'price_low':
                        return a.pricing.session30min - b.pricing.session30min;
                    case 'price_high':
                        return b.pricing.session60min - a.pricing.session60min;
                    case 'name':
                        return a.name.localeCompare(b.name);
                    default:
                        return 0;
                }
            });
        }

        return filtered;
    }, [experts, filters]);

    // Handle infinite scroll
    const handleLoadMore = useCallback(() => {
        if (!isLoading && pagination.pageNumber < pagination.pageCount) {
            fetchNextPage();
        }
    }, [isLoading, pagination.pageNumber, pagination.pageCount, fetchNextPage]);

    // Book session with validation
    const handleBookSession = useCallback(async (expertId: string, sessionData: {
        sessionType: '30min' | '60min';
        date: string;
        time: string;
    }) => {
        try {
            const expert = experts.find((e: Expert) => e.id === expertId);
            if (!expert) {
                throw new Error('Expert not found');
            }

            const price = sessionData.sessionType === '30min'
                ? expert.pricing.session30min
                : expert.pricing.session60min;

            const session = await bookSession({
                expertId,
                expertName: expert.name,
                expertImage: expert.image,
                ...sessionData,
                price,
                currency: expert.pricing.currency,
                status: 'pending'
            });

            return session;
        } catch (error) {
            console.error('Failed to book session:', error);
            throw error;
        }
    }, [experts, bookSession]);

    // Get expert by ID
    const getExpertById = useCallback((expertId: string) => {
        return experts.find((expert: Expert) => expert.id === expertId);
    }, [experts]);

    // Get sessions by expert ID
    const getSessionsByExpertId = useCallback((expertId: string) => {
        return sessions.filter(session => session.expertId === expertId);
    }, [sessions]);

    // Get upcoming sessions
    const upcomingSessions = useMemo(() => {
        const now = new Date();
        return sessions
            .filter(session => {
                const sessionDate = new Date(`${session.date} ${session.time}`);
                return sessionDate > now && session.status === 'confirmed';
            })
            .sort((a, b) => {
                const dateA = new Date(`${a.date} ${a.time}`);
                const dateB = new Date(`${b.date} ${b.time}`);
                return dateA.getTime() - dateB.getTime();
            });
    }, [sessions]);

    // Get past sessions
    const pastSessions = useMemo(() => {
        const now = new Date();
        return sessions
            .filter(session => {
                const sessionDate = new Date(`${session.date} ${session.time}`);
                return sessionDate < now || session.status === 'completed';
            })
            .sort((a, b) => {
                const dateA = new Date(`${a.date} ${a.time}`);
                const dateB = new Date(`${b.date} ${b.time}`);
                return dateB.getTime() - dateA.getTime();
            });
    }, [sessions]);

    // Cleanup
    useEffect(() => {
        return () => {
            if (searchTimeout.current) {
                clearTimeout(searchTimeout.current);
            }
        };
    }, []);

    return {
        // Data
        experts: filteredExperts,
        categories: categoriesWithCount,
        sessions,
        upcomingSessions,
        pastSessions,
        stats,
        filters,
        pagination,
        isLoading,
        error,
        selectedExpert,
        priceRange,
        availableSpecializations,
        availableLanguages,

        // Actions
        handleSearch,
        handleCategoryFilter,
        handlePriceRange,
        handleRatingFilter,
        handleSort,
        handleSpecializationFilter,
        handleAvailabilityFilter,
        handleLoadMore,
        handleBookSession,
        clearFilters,
        refreshExperts,
        refreshExpertsByCategory,
        fetchCategories,
        fetchExpertDetails,
        fetchSessions,
        cancelSession,
        toggleFavorite,
        setSelectedExpert,
        getExpertById,
        getSessionsByExpertId,
        fetchExpertsByCategory,
        fetchExperts,
        clearError,
        resetExperts
    };
}; 