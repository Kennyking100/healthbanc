import { useQuery } from '@tanstack/react-query';
import api from '@/utils/api';
import { useDealsStore } from '@/store/dealsStore';

export interface Deal {
    id: number;
    name: string;
    vendorId: number;
    price: number;
    discount: number;
    originalPrice: number;
    registrationFee: number;
    vendorName: string;
    logoBackgroundColor: string | null;
    logoURL: string;
    imageURL: string;
    tag: string | null;
    serviceId: number;
    isRenewable: boolean;
    registrationPlanId: number;
    subscriptionDuration: number;
    canBeDelivered: boolean;
    deliveryFee: number;
}

interface DealsResponse {
    data: Deal[];
    code: string;
    description: string;
}

export const useDeals = () => {
    const { setDeals, setLoading, setError, clearError } = useDealsStore();

    return useQuery<DealsResponse>({
        queryKey: ['deals'],
        queryFn: async () => {
            try {
                setLoading(true);
                clearError();
                const response = await api.get('/Plan/TopDiscounts');
                setDeals(response.data.data);
                return response.data;
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : 'Failed to fetch deals';
                setError(errorMessage);
                console.error('Error fetching deals:', error);
                throw error;
            } finally {
                setLoading(false);
            }
        },
        staleTime: 5 * 60 * 1000, // 5 minutes
        retry: 2,
    });
}; 