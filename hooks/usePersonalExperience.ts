import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from '@/utils/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLogger } from '@/context/LogtailProvider';

export const useGetWellnessGoals = () => {
    const { log } = useLogger();

    return useQuery({
        queryKey: ['wellnessGoals'],
        queryFn: async () => {
            try {
                log('Fetching wellness goals', 'info', {
                    timestamp: new Date().toISOString()
                });
                const response = await axios.get('/PersonalExperience/GetWellnessGoals');
                log('Wellness goals fetched successfully', 'info', {
                    data: response.data,
                    goalsCount: response.data?.length,
                    timestamp: new Date().toISOString()
                });
                return response.data;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || 'Failed to fetch wellness goals.';
                log('Failed to fetch wellness goals', 'error', {
                    error: errorMessage,
                    details: error,
                    responseData: error.response?.data,
                    timestamp: new Date().toISOString()
                });
                throw error;
            }
        },
        staleTime: 5 * 60 * 1000, // keeps data fresh for 5 minutes
    });
};

export const useSubmitResponses = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (payload: any) => {
            log('Submitting personal experience responses', 'info', {
                payloadSize: Object.keys(payload).length,
                responseCount: Object.values(payload).length,
                timestamp: new Date().toISOString()
            });

            const { data } = await axios.post('/PersonalExperience/SubmitResponses', payload);

            log('Personal experience responses submitted successfully', 'info', {
                response: data,
                timestamp: new Date().toISOString()
            });

            return data;
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || 'Response Submission failed. Please try again.';
            log('Failed to submit personal experience responses', 'error', {
                error: errorMessage,
                details: error,
                responseData: error.response?.data,
                timestamp: new Date().toISOString()
            });
        }
    });
};