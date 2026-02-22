import { useEffect } from 'react';
import { usePlanDetailsStore } from '@/store/planDetailsStore';

interface UsePlanDetailsOptions {
    productID: number;
    autoFetch?: boolean;
}

export const usePlanDetails = ({ productID, autoFetch = true }: UsePlanDetailsOptions) => {
    const { currentPlan, isLoading, error, fetchPlanDetails } = usePlanDetailsStore();

    useEffect(() => {
        if (autoFetch && productID) {
            fetchPlanDetails(productID);
        }
    }, [productID, autoFetch]);

    return {
        plan: currentPlan,
        isLoading,
        error,
        refetch: () => fetchPlanDetails(productID)
    };
}; 