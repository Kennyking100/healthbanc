
import { useState, useCallback } from 'react';
import api from '@/utils/api';

/**
 * Hook for initializing expert session payments
 * 
 * @example
 * ```typescript
 * const { initializePayment, isLoading, error, success } = useExpertPayment();
 * 
 * const handlePayment = async () => {
 *   const result = await initializePayment({
 *     expertBookingId: 2,
 *     note: "Payment for nutrition consultation",
 *     otp: "123456",
 *     paymentType: 0 // 0 for card, 1 for wallet
 *   });
 *   
 *   if (result.success) {
 *     console.log('Payment initialized:', result.data);
 *   } else {
 *     console.error('Payment failed:', result.message);
 *   }
 * };
 * ```
 */

interface InitializeExpertPaymentRequest {
    expertBookingId: number;
    note: string;
    otp: string;
    paymentType: number; // 0 for card, 1 for wallet
}

interface InitializeExpertPaymentResponse {
    success: boolean;
    message: string;
    data?: {
        transactionId?: string;
        reference?: string;
        requiresOtp?: boolean;
        amount?: number;
    };
    code?: string;
    description?: string;
}

interface UseExpertPaymentReturn {
    initializePayment: (data: InitializeExpertPaymentRequest) => Promise<InitializeExpertPaymentResponse>;
    isLoading: boolean;
    error: string | null;
    success: boolean;
    resetState: () => void;
}

export const useExpertPayment = (): UseExpertPaymentReturn => {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    const initializePayment = useCallback(async (data: InitializeExpertPaymentRequest): Promise<InitializeExpertPaymentResponse> => {
        setIsLoading(true);
        setError(null);
        setSuccess(false);

        try {
            const response = await api.post<InitializeExpertPaymentResponse>('/Expert/InitializePayment', data);
            console.log('Expert payment initialization response:', response.data);

            if (response.data.code === "00") {
                setSuccess(true);
                return {
                    success: true,
                    message: response.data.description || 'Payment initialized successfully',
                    data: response.data.data
                };
            } else {
                const errorMessage = response.data.description || 'Failed to initialize payment';
                setError(errorMessage);
                return {
                    success: false,
                    message: errorMessage
                };
            }
        } catch (err: any) {
            console.error('Expert payment initialization error:', err, err?.response?.data);
            const errorMessage = err.response?.data?.description || err.response?.data?.message || err.message || 'Failed to initialize payment';
            setError(errorMessage);

            return {
                success: false,
                message: errorMessage
            };
        } finally {
            setIsLoading(false);
        }
    }, []);

    const resetState = useCallback(() => {
        setIsLoading(false);
        setError(null);
        setSuccess(false);
    }, []);

    return {
        initializePayment,
        isLoading,
        error,
        success,
        resetState
    };
}; 