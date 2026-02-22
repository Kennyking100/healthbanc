import { useMutation } from '@tanstack/react-query';
import axios from '@/utils/api';
import { useUserDataStore } from '@/store/userDataStore';
import { useLogger } from '@/context/LogtailProvider';

type HealthDetail = {
    weight?: string;
    height?: string;
    allergies?: string;
};

type UpdateProfilePayload = {
    firstName?: string;
    lastName?: string;
    phonenumber?: string;
    address?: string;
    state?: string;
    dateOfBirth?: string;
    updateHealthDetail?: HealthDetail;
    image?: string;
};

export const useUpdateProfile = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (payload: UpdateProfilePayload) => {
            log('Updating profile', 'info', { payload });
            const res = await axios.patch('/Customer/UpdateProfile', payload);
            const result = res.data;
            console.log('result profile updater', result);
            if (result.code !== '00') {
                const description = result?.description || 'Profile update failed';
                log('Invalid update profile response', 'error', { response: result });
                throw new Error(description);
            }

            log('Profile updated successfully', 'info', { response: result });
            return result;
        },

        onSuccess: (_data, variables) => {
            // Server returns only code/description; optimistically merge variables into store
            const updateProfileInStore = useUserDataStore.getState().updateProfile;
            const fullName = [variables.firstName, variables.lastName].filter(Boolean).join(' ').trim();

            updateProfileInStore({
                ...(fullName ? { fullName } : {}),
                ...(variables.phonenumber ? { phoneNumber: variables.phonenumber } : {}),
                ...(variables.address ? { address: variables.address } : {}),
                ...(variables.state ? { state: variables.state } : {}),
                ...(variables.dateOfBirth ? { dob: variables.dateOfBirth } : {}),
                ...(variables.image ? { avatar: variables.image } : {}),
                ...(variables.updateHealthDetail
                    ? {
                        healthDetailDTO: {
                            height: variables.updateHealthDetail.height,
                            weight: variables.updateHealthDetail.weight,
                            ...(variables.updateHealthDetail.allergies
                                ? { allergies: variables.updateHealthDetail.allergies }
                                : {}),
                        },
                    }
                    : {}),
            });
        },

        onError: (error: any) => {
            const errorMessage = error.response?.data?.description || error?.message || 'Profile update failed. Please try again.';
            log('Profile update error', 'error', {
                error: errorMessage,
                details: error
            });
        },
    });
};
