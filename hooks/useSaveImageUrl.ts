import { useMutation, UseMutationResult } from '@tanstack/react-query';
import { Alert } from 'react-native';
import api from '@/utils/api';

interface SaveImageUrlParams {
    image: string;
}

interface SaveImageUrlResponse {
    success: boolean;
    // Add other fields as needed
}

export const useSaveImageUrl = (): UseMutationResult<
    SaveImageUrlResponse,
    Error,
    SaveImageUrlParams,
    unknown
> => {
    return useMutation<SaveImageUrlResponse, Error, SaveImageUrlParams>({
        mutationFn: async (params) => {
            const { data } = await api.patch('/Customer/UpdateProfileImage', params, {
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                },
            });
            console.log('data', data);
            if (!data?.data?.url) {
                throw new Error(data?.message || 'Failed to save image URL');
            }
            return data;
        },
        onError: (error: any) => {
            Alert.alert('Save ', error.message || 'Failed to save image URL!');
        },
    });
}; 