import { useMutation } from '@tanstack/react-query';
import api from '@/utils/api';

interface AddDeviceTokenPayload {
    token: string;
    platform: string;
}

export const useAddDeviceToken = () => {
    return useMutation({
        mutationFn: async (payload: AddDeviceTokenPayload) => {
            const response = await api.post('/Device/Add', payload);
            console.log('Token added successfully', response.data);
            return response.data;
        },
    });
}; 