import { useMutation } from '@tanstack/react-query';
import axios from '@/utils/api';
import { useLogger } from '@/context/LogtailProvider';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUserDataStore } from '@/store/userDataStore';
import { useCart } from '@/context/CartContext';

interface DeleteAccountPayload {
    reason: string;
    feedback?: string | object;
}

export const useAccountDeletion = () => {
    const { log } = useLogger();
    const clearProfile = useUserDataStore(state => state.clearProfile);
    const { switchUser } = useCart();

    return useMutation({
        mutationFn: async (payload: DeleteAccountPayload) => {
            log('Account deletion request', 'info', {
                reason: payload.reason,
                hasFeedback: !!payload.feedback,
                timestamp: new Date().toISOString()
            });

            const response = await axios.post('/Identity/Delete', payload);
            return response.data;
        },
        onSuccess: async (data) => {
            log('Account deletion successful', 'info', {
                responseCode: data.code,
                timestamp: new Date().toISOString()
            });

            // Clean up user data after successful deletion
            try {
                await AsyncStorage.multiRemove([
                    'access_token',
                    'refresh_token',
                    'expiry_time',
                    'userProfile',
                    'onboardingData'
                ]);

                // Clear profile from store
                clearProfile();

                // Clear cart for the deleted user
                await switchUser(null);

                log('User data cleaned up after account deletion', 'info');
            } catch (error) {
                log('Error cleaning up user data after account deletion', 'error', {
                    error: error instanceof Error ? error.message : String(error)
                });
            }
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || 'Account deletion failed.';
            log('Account deletion error', 'error', {
                error: errorMessage,
                details: error,
                timestamp: new Date().toISOString()
            });
        }
    });
};
