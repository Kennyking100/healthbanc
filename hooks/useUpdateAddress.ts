import { useMutation } from '@tanstack/react-query';
import axios from '@/utils/api';
import { useUserDataStore } from '@/store/userDataStore';
import { useLogger } from '@/context/LogtailProvider';

type UpdateAddressPayload = {
    deliveryAddress: string;
};

export const useUpdateAddress = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (payload: UpdateAddressPayload) => {
            log('Updating address', 'info', { payload });
            const res = await axios.patch('/Customer/UpdateAddress', payload);
            const result = res.data;
            console.log('result address updater', result);
            if (result.code !== '00' || !result.description) {
                log('Invalid update address response', 'error', { response: result });
                throw new Error('Invalid update address response');
            }

            log('Address updated successfully', 'info', { data: result });
            return { ...result, userDeliveryAddress: payload.deliveryAddress };
        },

        onSuccess: (data) => {
            log('Address update store updated', 'info', { data });
            const updateProfileInStore = useUserDataStore.getState().updateProfile;
            updateProfileInStore({
                deliveryAddress: data.userDeliveryAddress,
            });
        },

        onError: (error: any) => {
            const errorMessage = error.response?.data?.description || 'Address update failed. Please try again.';
            log('Address update error', 'error', {
                error: errorMessage,
                details: error
            });
        },
    });
}; 