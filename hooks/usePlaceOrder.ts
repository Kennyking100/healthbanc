import { useMutation } from '@tanstack/react-query';
import { useLogger } from '@/context/LogtailProvider';
import api from '@/utils/api';

interface PlaceOrderData {
    cartId: number;
    note: string;
    paymentType: 0 | 1; // 0 for card, 1 for wallet
    isMobile: boolean;
}

export const usePlaceOrder = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (data: PlaceOrderData) => {
            log('Initializing payment', 'info', { orderData: data });

            const payload = {
                ...data,
                isMobile: true
            };

            console.log('data', payload);
            const response = await api.post('/Payment/Initialize', payload);
            console.log('response', response);

            if (response.data.code !== '00') {
                throw new Error(response.data.description || 'Failed to initialize payment');
            }

            log('Payment initialized successfully', 'info', { result: response.data });
            return response.data;
        },
        onError: (error: any) => {
            console.log('error', error);
            log('Payment initialization failed', 'error', {
                error: error.message,
                details: error
            });
        }
    });
};
