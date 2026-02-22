import { useQuery } from '@tanstack/react-query';
import api from '@/utils/api';
import { useLogger } from '@/context/LogtailProvider';

export interface RewardPointsResponse {
    totalPoints: number;
    code: string;
}

export const useRewardPoints = () => {
    const { log } = useLogger();

    return useQuery<RewardPointsResponse>({
        queryKey: ['reward-points'],
        queryFn: async () => {
            try {
                log('Fetching reward points', 'info', { timestamp: new Date().toISOString() });
                const response = await api.get('/Identity/RewardPoints');
                if (response.data && response.data.data) {
                    log('Reward points fetched successfully', 'info', { data: response.data.data, timestamp: new Date().toISOString() });
                    return response.data.data;
                } else {
                    throw new Error(response.data?.description || 'Failed to fetch reward points');
                }
            } catch (error: any) {
                log('Failed to fetch reward points', 'error', { error: error.message, timestamp: new Date().toISOString() });
                throw error;
            }
        },
        staleTime: 2 * 60 * 1000, // 2 minutes
        gcTime: 5 * 60 * 1000, // 5 minutes
        retry: 2,
    });
}; 