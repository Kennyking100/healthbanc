import { useState, useCallback } from 'react';
import api from '@/utils/api';

/**
 * Hook for booking expert sessions
 * 
 * @example
 * ```typescript
 * const { bookSession, isLoading, error, success } = useBookExpertSession();
 * 
 * const handleBooking = async () => {
 *   const result = await bookSession({
 *     expertId: 1,
 *     topic: "Nutrition",
 *     additionalTopics: "Weight loss",
 *     contactMethod: "email",
 *     email: "user@example.com",
 *     phone: "+2341234567890",
 *     numberOfSessions: 1,
 *     bookingDate: "2025-08-02T10:00:00.000Z"
 *   });
 *   
 *   if (result.success) {
 *     console.log('Booking successful:', result.data);
 *     // Now you can use the bookingId to initialize payment separately
 *     console.log('Booking ID:', result.data.bookingId);
 *   } else {
 *     console.error('Booking failed:', result.message);
 *   }
 * };
 * ```
 */

interface BookExpertSessionRequest {
    expertId: number;
    topic: string;
    additionalTopics: string;
    contactMethod: string;
    email: string;
    phone: string;
    numberOfSessions: number;
    bookingDate: string; // ISO 8601 date string
}

interface BookExpertSessionResponse {
    success: boolean;
    message: string;
    data?: {
        bookingId?: string;
        sessionDetails?: {
            expertId: number;
            topic: string;
            bookingDate: string;
            contactMethod: string;
            numberOfSessions: number;
            email: string;
            phone: string;
        };
    };
    code?: string;
    description?: string;
}

interface UseBookExpertSessionReturn {
    bookSession: (data: BookExpertSessionRequest) => Promise<BookExpertSessionResponse>;
    isLoading: boolean;
    error: string | null;
    success: boolean;
    resetState: () => void;
}

export const useBookExpertSession = (): UseBookExpertSessionReturn => {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    const bookSession = useCallback(async (data: BookExpertSessionRequest): Promise<BookExpertSessionResponse> => {
        setIsLoading(true);
        setError(null);
        setSuccess(false);

        try {
            const response = await api.post<BookExpertSessionResponse>('/Expert/BookExpertSession', data);
            console.log('BookExpertSession API response:....................', response.data);

            if (response.data.code === "00") {
                setSuccess(true);
                return {
                    success: true,
                    message: response.data.description || 'Session booked successfully',
                    data: response.data.data
                };
            } else {
                const errorMessage = response.data.description || 'Failed to book session';
                setError(errorMessage);
                return {
                    success: false,
                    message: errorMessage
                };
            }
        } catch (err: any) {
            console.error('BookExpertSession API error:', err, err?.response?.data);
            const errorMessage = err.response?.data?.description || err.response?.data?.message || err.message || 'Failed to book session';
            setError(errorMessage);

            // Return error response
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
        bookSession,
        isLoading,
        error,
        success,
        resetState
    };
}; 