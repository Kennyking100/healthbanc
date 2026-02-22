import { useQuery } from '@tanstack/react-query';
import api from '@/utils/api';
import { useLogger } from '@/context/LogtailProvider';

export interface RewardHistoryItem {
    id: string;
    type: string;
    amount: number;
    description: string;
    date: string;
    status: string;
    earnedAt?: string;
    referredName?: string;
    reference?: string;
    points?: number;
    // Add more fields as needed based on actual API response
}

export const useRewardHistory = () => {
    const { log } = useLogger();
    return useQuery<RewardHistoryItem[]>({
        queryKey: ['reward-history'],
        queryFn: async () => {
            try {
                log('Fetching reward history', 'info', { timestamp: new Date().toISOString() });
                const response = await api.get('/Identity/RewardHistory');
                if (response.data && response.data.data) {
                    log('Reward history fetched successfully', 'info', { count: response.data.data.length, timestamp: new Date().toISOString() });
                    return response.data.data;
                } else {
                    throw new Error(response.data?.description || 'Failed to fetch reward history');
                }
            } catch (error: any) {
                log('Failed to fetch reward history', 'error', { error: error.message, timestamp: new Date().toISOString() });
                throw error;
            }
        },
        staleTime: 1 * 60 * 1000, // 1 minutes
        gcTime: 2 * 60 * 1000, // 2 minutes
        retry: 2,
    });
}; 