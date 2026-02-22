import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '@/utils/api';
import { expiringStorage } from '@/utils/expiringStorage';

export interface ExpertCategory {
    id: string;
    title: string;
    description: string;
    image: string;
    lightBgColor: string;
    darkBgColor: string;
    expertCount?: number;
}

export interface Expert {
    id: string;
    name: string;
    title: string;
    category: string;
    categoryId: string;
    description: string;
    image: string;
    rating: number;
    reviewCount: number;
    experience: number; // years of experience
    specializations: string[];
    languages: string[];
    availability: {
        days: string[];
        timeSlots: string[];
    };
    pricing: {
        session30min: number;
        session60min: number;
        currency: string;
    };
    isAvailable: boolean;
    isFavorite: boolean;
}

export interface ExpertSession {
    id: string;
    expertId: string;
    expertName: string;
    expertImage: string;
    sessionType: '30min' | '60min';
    date: string;
    time: string;
    status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
    price: number;
    currency: string;
}

export interface ExpertFilters {
    category?: string;
    searchQuery?: string;
    priceRange?: {
        min: number;
        max: number;
    };
    availability?: string[];
    specializations?: string[];
    rating?: number;
    sortBy?: 'rating' | 'experience' | 'price_low' | 'price_high' | 'name';
}

interface ExpertStats {
    totalExperts: number;
    totalCategories: number;
    totalSessions: number;
}

interface ExpertPagination {
    pageNumber: number;
    pageSize: number;
    pageCount: number;
    recordCount: number;
}

interface ExpertState {
    expertsByCategory: { [key: string]: Expert[] };
    categories: ExpertCategory[];
    sessions: ExpertSession[];
    stats: ExpertStats;
    filters: ExpertFilters;
    pagination: ExpertPagination;
    isLoading: boolean;
    error: {
        categories: string | null;
        experts: string | null;
    };
    selectedExpert: Expert | null;
    expertsLastFetched: number; // Add a timestamp for expert data

    // Actions
    setFilters: (filters: Partial<ExpertFilters>) => void;
    clearFilters: () => void;
    fetchExperts: (page?: number) => Promise<void>;
    fetchExpertsByCategory: (categoryId: string, page?: number) => Promise<void>;
    fetchNextPage: () => Promise<void>;
    refreshExperts: () => Promise<void>;
    refreshExpertsByCategory: (categoryId: string) => Promise<void>;
    fetchCategories: () => Promise<void>;
    fetchExpertDetails: (expertId: string) => Promise<void>;
    fetchSessions: () => Promise<void>;
    bookSession: (sessionData: Partial<ExpertSession>) => Promise<ExpertSession>;
    cancelSession: (sessionId: string) => Promise<void>;
    toggleFavorite: (expertId: string) => void;
    setSelectedExpert: (expert: Expert | null) => void;
    clearError: () => void;
    resetExperts: () => void;
}

export const useExpertsStore = create<ExpertState>()(
    persist(
        (set, get) => ({
            expertsByCategory: {},
            categories: [],
            sessions: [],
            stats: {
                totalExperts: 0,
                totalCategories: 0,
                totalSessions: 0
            },
            filters: {},
            pagination: {
                pageNumber: 1,
                pageSize: 20,
                pageCount: 1,
                recordCount: 0
            },
            isLoading: false,
            error: { categories: null, experts: null },
            selectedExpert: null,
            expertsLastFetched: 0, // Add a timestamp for expert data

            setFilters: (newFilters) => {
                const currentFilters = get().filters;
                const hasSignificantChanges = Object.keys(newFilters).some(key => {
                    const newValue = newFilters[key as keyof ExpertFilters];
                    const currentValue = currentFilters[key as keyof ExpertFilters];

                    if (key === 'priceRange') {
                        return JSON.stringify(newValue) !== JSON.stringify(currentValue);
                    }
                    return newValue !== currentValue;
                });

                set((state) => ({
                    filters: { ...state.filters, ...newFilters },
                    pagination: { ...state.pagination, pageNumber: 1 },
                    error: { categories: null, experts: null }
                }));

                if (hasSignificantChanges) {
                    get().fetchExperts(1);
                }
            },

            clearFilters: () => {
                set(state => ({ ...state, filters: {}, error: { categories: null, experts: null } }));
                get().fetchExperts(1);
            },

            fetchExperts: async (page = 1) => {
                const state = get();
                const { filters } = state;

                // Check if data is expired (older than 5 minutes)
                const now = Date.now();
                if (state.expertsLastFetched && now - state.expertsLastFetched < 300000 && page === 1 && state.expertsByCategory.all?.length) {
                    // Data is still fresh, do not refetch
                    return;
                }

                try {
                    set(state => ({ ...state, isLoading: true, error: { ...state.error, experts: null } }));

                    const params = new URLSearchParams({
                        page: page.toString(),
                        pageSize: state.pagination.pageSize.toString(),
                    });

                    // Add filters to params
                    if (filters.category) {
                        params.append('category', filters.category);
                    }
                    if (filters.searchQuery) {
                        params.append('search', filters.searchQuery);
                    }
                    if (filters.rating) {
                        params.append('minRating', filters.rating.toString());
                    }
                    if (filters.sortBy) {
                        params.append('sortBy', filters.sortBy);
                    }

                    const response = await api.get(`Expert/GetExperts?${params.toString()}`);
                    console.log('fetchExperts API response:', response.data);

                    if (response.data.code === "00") {
                        const { data, pageNumber, pageSize, pageCount, recordCount } = response.data;
                        // Handle both array and object with experts property
                        const experts = Array.isArray(data) ? data : (data?.experts || []);

                        set((state) => {
                            let newExperts;
                            if (pageNumber === 1) {
                                newExperts = experts;
                            } else {
                                const existing = state.expertsByCategory.all || [];
                                newExperts = [
                                    ...existing,
                                    ...experts.filter(e => !existing.some(ex => ex.id === e.id))
                                ];
                            }
                            return {
                                ...state,
                                expertsByCategory: {
                                    ...state.expertsByCategory,
                                    all: newExperts
                                },
                                stats: {
                                    ...state.stats,
                                    totalExperts: Array.isArray(newExperts) ? newExperts.length : 0
                                },
                                pagination: {
                                    pageNumber: pageNumber || 1,
                                    pageSize: pageSize || 20,
                                    pageCount: pageCount || 1,
                                    recordCount: recordCount || (Array.isArray(newExperts) ? newExperts.length : 0)
                                },
                                error: { ...state.error, experts: null },
                                expertsLastFetched: Date.now(), // Update timestamp
                            };
                        });
                    } else {
                        set(state => ({ ...state, error: { ...state.error, experts: response.data.description || 'Failed to fetch experts' } }));
                    }
                } catch (error) {
                    set(state => ({
                        ...state,
                        error: { ...state.error, experts: error instanceof Error ? error.message : 'An error occurred while fetching experts' }
                    }));
                } finally {
                    set(state => ({ ...state, isLoading: false }));
                }
            },

            fetchExpertsByCategory: async (categoryId: string, page = 1) => {
                const state = get();

                try {
                    set(state => ({ ...state, isLoading: true, error: { ...state.error, experts: null } }));

                    const params = new URLSearchParams({
                        page: page.toString(),
                        pageSize: state.pagination.pageSize.toString(),
                    });

                    const response = await api.get(`Expert/ExpertsByField?HealthFieldId=${categoryId}`);
                    console.log('fetchExpertsByCategory API response:', response.data);

                    if (response.data.code === "00") {
                        const { data, pageNumber, pageSize, pageCount, recordCount } = response.data;
                        // Handle both array and object with experts property
                        const experts = Array.isArray(data) ? data : (data?.experts || []);

                        set((state) => {
                            let newExperts;
                            if (pageNumber === 1) {
                                newExperts = experts;
                            } else {
                                const existing = state.expertsByCategory[categoryId] || [];
                                newExperts = [
                                    ...existing,
                                    ...experts.filter(e => !existing.some(ex => ex.id === e.id))
                                ];
                            }
                            return {
                                ...state,
                                expertsByCategory: {
                                    ...state.expertsByCategory,
                                    [categoryId]: newExperts
                                },
                                stats: {
                                    ...state.stats,
                                    totalExperts: Array.isArray(newExperts) ? newExperts.length : 0
                                },
                                pagination: {
                                    pageNumber: pageNumber || 1,
                                    pageSize: pageSize || 20,
                                    pageCount: pageCount || 1,
                                    recordCount: recordCount || (Array.isArray(newExperts) ? newExperts.length : 0)
                                },
                                error: { ...state.error, experts: null }
                            };
                        });
                    } else {
                        set(state => ({ ...state, error: { ...state.error, experts: response.data.description || 'Failed to fetch experts by category' } }));
                    }
                } catch (error: any) {
                    console.error('API error while fetching experts by category:', error, error?.response?.data);
                    set(state => ({
                        ...state,
                        error: { ...state.error, experts: error instanceof Error ? error.message : (error?.response?.data?.description || 'An error occurred while fetching experts by category') }
                    }));
                } finally {
                    set(state => ({ ...state, isLoading: false }));
                }
            },

            fetchNextPage: async () => {
                const state = get();
                if (state.pagination.pageNumber < state.pagination.pageCount) {
                    await get().fetchExperts(state.pagination.pageNumber + 1);
                }
            },

            refreshExperts: async () => {
                set({ pagination: { ...get().pagination, pageNumber: 1 } });
                await get().fetchExperts(1);
            },

            refreshExpertsByCategory: async (categoryId: string) => {
                set({ pagination: { ...get().pagination, pageNumber: 1 } });
                await get().fetchExpertsByCategory(categoryId, 1);
            },

            fetchCategories: async () => {
                try {
                    set(state => ({ ...state, isLoading: true, error: { ...state.error, categories: null } }));

                    const response = await api.get('Expert/HealthFieldsList');
                    console.log('fetchCategories API response:', response.data);

                    if (response.data.code === "00") {
                        const { data } = response.data;
                        // Handle both array and object with categories property
                        const categories = Array.isArray(data) ? data : (data?.categories || []);
                        set(state => ({
                            ...state,
                            categories,
                            stats: {
                                ...state.stats,
                                totalCategories: Array.isArray(categories) ? categories.length : 0
                            },
                            error: { ...state.error, categories: null }
                        }));
                    } else {
                        set(state => ({ ...state, error: { ...state.error, categories: response.data.description || 'Failed to fetch categories' } }));
                    }
                } catch (error) {
                    set(state => ({
                        ...state,
                        error: { ...state.error, categories: error instanceof Error ? error.message : 'An error occurred while fetching categories' }
                    }));
                } finally {
                    set(state => ({ ...state, isLoading: false }));
                }
            },

            fetchExpertDetails: async (expertId: string) => {
                console.log('Store fetchExpertDetails called with:', expertId);
                try {
                    set(state => ({ ...state, isLoading: true, error: { ...state.error, experts: null } }));

                    const response = await api.get(`Expert/GetExpert?Id=${expertId}`);

                    console.log('fetchExpertDetails API response:', response);

                    if (response.data.code === "00") {
                        const expert = response.data.data as Expert;
                        console.log('Setting selectedExpert:', expert);
                        set(state => ({ ...state, selectedExpert: expert, error: { ...state.error, experts: null } }));
                    } else {
                        console.log('API returned error:', response.data.description);
                        set(state => ({ ...state, error: { ...state.error, experts: response.data.description || 'Failed to fetch expert details' } }));
                    }
                } catch (error: any) {
                    console.error('API error while fetching expert details:', error, error?.response?.data);
                    set(state => ({
                        ...state,
                        error: { ...state.error, experts: error instanceof Error ? error.message : (error?.response?.data?.description || 'An error occurred while fetching expert details') }
                    }));
                } finally {
                    set(state => ({ ...state, isLoading: false }));
                }
            },

            fetchSessions: async () => {
                try {
                    set(state => ({ ...state, isLoading: true, error: { ...state.error, experts: null } }));

                    const response = await api.get('/experts/sessions');

                    if (response.data.code === "00") {
                        const sessions = response.data.data as ExpertSession[];
                        set(state => ({
                            ...state,
                            sessions,
                            stats: {
                                ...state.stats,
                                totalSessions: sessions.length
                            },
                            error: { ...state.error, experts: null }
                        }));
                    } else {
                        set(state => ({ ...state, error: { ...state.error, experts: response.data.description || 'Failed to fetch sessions' } }));
                    }
                } catch (error) {
                    set(state => ({
                        ...state,
                        error: { ...state.error, experts: error instanceof Error ? error.message : 'An error occurred while fetching sessions' }
                    }));
                } finally {
                    set(state => ({ ...state, isLoading: false }));
                }
            },

            bookSession: async (sessionData: Partial<ExpertSession>) => {
                try {
                    set(state => ({ ...state, isLoading: true, error: { ...state.error, experts: null } }));

                    const response = await api.post('/experts/sessions', sessionData);

                    if (response.data.code === "00") {
                        const newSession = response.data.data as ExpertSession;
                        set(state => ({
                            ...state,
                            sessions: [...state.sessions, newSession],
                            stats: {
                                ...state.stats,
                                totalSessions: state.stats.totalSessions + 1
                            },
                            error: { ...state.error, experts: null }
                        }));
                        return newSession;
                    } else {
                        set(state => ({ ...state, error: { ...state.error, experts: response.data.description || 'Failed to book session' } }));
                        throw new Error(response.data.description || 'Failed to book session');
                    }
                } catch (error) {
                    set(state => ({
                        ...state,
                        error: { ...state.error, experts: error instanceof Error ? error.message : 'An error occurred while booking session' }
                    }));
                    throw error;
                } finally {
                    set(state => ({ ...state, isLoading: false }));
                }
            },

            cancelSession: async (sessionId: string) => {
                try {
                    set(state => ({ ...state, isLoading: true, error: { ...state.error, experts: null } }));

                    const response = await api.put(`/experts/sessions/${sessionId}/cancel`);

                    if (response.data.code === "00") {
                        set(state => ({
                            ...state,
                            sessions: state.sessions.map(session =>
                                session.id === sessionId
                                    ? { ...session, status: 'cancelled' as const }
                                    : session
                            ),
                            error: { ...state.error, experts: null }
                        }));
                    } else {
                        set(state => ({ ...state, error: { ...state.error, experts: response.data.description || 'Failed to cancel session' } }));
                        throw new Error(response.data.description || 'Failed to cancel session');
                    }
                } catch (error) {
                    set(state => ({
                        ...state,
                        error: { ...state.error, experts: error instanceof Error ? error.message : 'An error occurred while cancelling session' }
                    }));
                    throw error;
                } finally {
                    set(state => ({ ...state, isLoading: false }));
                }
            },

            toggleFavorite: (expertId: string) => {
                set((state) => ({
                    expertsByCategory: {
                        ...state.expertsByCategory,
                        all: state.expertsByCategory.all?.map(expert =>
                            expert.id === expertId
                                ? { ...expert, isFavorite: !expert.isFavorite }
                                : expert
                        )
                    }
                }));
            },

            setSelectedExpert: (expert: Expert | null) => {
                set(state => ({ ...state, selectedExpert: expert }));
            },
            clearError: () => set(state => ({ ...state, error: { categories: null, experts: null } })),
            resetExperts: () => set(state => ({
                ...state,
                expertsByCategory: {},
                pagination: { ...state.pagination, pageNumber: 1 }
            })),
        }),
        {
            name: 'experts-storage',
            storage: createJSONStorage(() => expiringStorage),
            partialize: (state) => ({
                expertsByCategory: state.expertsByCategory,
                sessions: state.sessions,
                selectedExpert: state.selectedExpert,
                // categories is intentionally omitted
                // stats, filters, pagination, error, isLoading, expertsLastFetched are not persisted
                expertsLastFetched: state.expertsLastFetched,
            }),
        }
    )
); 