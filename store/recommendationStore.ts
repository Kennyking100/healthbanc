import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface PlanDescription {
    id: number;
    name: string;
    createdAt: string;
}

interface Charge {
    name: string;
    id: number;
    amount: number;
    vendorId: number;
}

export interface Plan {
    id: number;
    name: string;
    price: number;
    originalPrice: number;
    vendorName: string;
    vendorId: number;
    imageURL: string;
    logoURL: string;
    planDescriptions: PlanDescription[];
    mandatoryCharges: Charge[];
    optionalCharges: Charge[];
    images: string[];
    categoryName: string | null;
    subCategoryName: string;
    timeLine: number;
    timePeriods: number;
    logoBackgroundColor: string;
    tag: string | null;
    serviceId: number;
    isRenewable: boolean;
    subscriptionDuration: number;
}

interface ApiResponse {
    data: Plan[];
    pageNumber: number;
    pageSize: number;
    pageCount: number;
    recordCount: number;
    code: string;
    description: string;
}

interface RecommendationState {
    plans: Plan[];
    pagination: {
        currentPage: number;
        totalPages: number;
        totalRecords: number;
        pageSize: number;
    };
    lastFetched: string | null;
    isLoading: boolean;
    error: string | null;

    // Actions
    setPlansData: (response: ApiResponse) => void;
    clearPlans: () => void;
    setLoading: (isLoading: boolean) => void;
    setError: (error: string | null) => void;

    // Computed getters
    getSubscriptionPlans: () => Plan[];
    getOneTimePlans: () => Plan[];
    getPlansByVendor: (vendorId: number) => Plan[];
    getPlansByCategory: (category: string) => Plan[];
    getSortedByPrice: (ascending?: boolean) => Plan[];
    getDiscountedPlans: () => Plan[];
}

export const useRecommendationStore = create<RecommendationState>()(
    persist(
        (set, get) => ({
            plans: [],
            pagination: {
                currentPage: 1,
                totalPages: 1,
                totalRecords: 0,
                pageSize: 20
            },
            lastFetched: null,
            isLoading: false,
            error: null,

            setPlansData: (response) => set({
                plans: response.data,
                pagination: {
                    currentPage: response.pageNumber,
                    totalPages: response.pageCount,
                    totalRecords: response.recordCount,
                    pageSize: response.pageSize
                },
                lastFetched: new Date().toISOString(),
                error: null
            }),

            clearPlans: () => set({
                plans: [],
                pagination: {
                    currentPage: 1,
                    totalPages: 1,
                    totalRecords: 0,
                    pageSize: 20
                },
                lastFetched: null
            }),

            setLoading: (isLoading) => set({ isLoading }),

            setError: (error) => set({ error, isLoading: false }),

            // Computed getters
            getSubscriptionPlans: () => {
                const { plans } = get();
                return plans.filter(plan => plan.isRenewable);
            },

            getOneTimePlans: () => {
                const { plans } = get();
                return plans.filter(plan => !plan.isRenewable);
            },

            getPlansByVendor: (vendorId) => {
                const { plans } = get();
                return plans.filter(plan => plan.vendorId === vendorId);
            },

            getPlansByCategory: (category) => {
                const { plans } = get();
                return plans.filter(plan => plan.categoryName === category);
            },

            getSortedByPrice: (ascending = true) => {
                const { plans } = get();
                return [...plans].sort((a, b) =>
                    ascending ? a.price - b.price : b.price - a.price
                );
            },

            getDiscountedPlans: () => {
                const { plans } = get();
                return plans.filter(plan => plan.originalPrice > plan.price)
                    .sort((a, b) => {
                        const discountA = ((a.originalPrice - a.price) / a.originalPrice) * 100;
                        const discountB = ((b.originalPrice - b.price) / b.originalPrice) * 100;
                        return discountB - discountA;
                    });
            }
        }),
        {
            name: 'recommendations-storage',
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (state) => ({
                plans: state.plans,
                pagination: state.pagination,
                lastFetched: state.lastFetched
            })
        }
    )
); 