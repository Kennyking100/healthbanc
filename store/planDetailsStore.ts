import { create } from 'zustand';
import api from '@/utils/api';
import { useLogger } from '@/context/LogtailProvider';

export interface PlanDescription {
    id: number;
    name: string;
    createdAt: string;
}

export interface PlanDetails {
    productID: number;
    productName: string;
    vendorId: number;
    vendor: string;
    categoryName: string;
    categoryId: number;
    subCategoryName: string;
    subCategoryId: number | null;
    discount: number;
    retailPrice: number;
    availableForSubscription: boolean;
    status: number;
    planDescriptions: PlanDescription[];
    mandatoryCharges: any[];
    optionalCharges: any[];
    images: string[];
    timeLine: number;
    timePeriods: number;
    tag: string | null;
    price: number;
    isRenewable: boolean
}

interface PlanDetailsState {
    currentPlan: PlanDetails | null;
    isLoading: boolean;
    error: string | null;
    fetchPlanDetails: (id: number) => Promise<void>;
}

export const usePlanDetailsStore = create<PlanDetailsState>((set) => ({
    currentPlan: null,
    isLoading: false,
    error: null,
    fetchPlanDetails: async (id: number) => {

        try {
            set({ isLoading: true, error: null });
            const response = await api.get(`/Plan/AllPlans?PlanId=${id}`);
            console.log("response details of plan", response.data.data.allProducts);

            if (response.data.code === "00") {

                set({ currentPlan: response.data.data.allProducts[0] });
            } else {
                set({ error: response.data.description || 'Failed to fetch plan details' });
            }
        } catch (error) {
            set({ error: error instanceof Error ? error.message : 'An error occurred while fetching plan details' });
        } finally {
            set({ isLoading: false });
        }
    }
})); 