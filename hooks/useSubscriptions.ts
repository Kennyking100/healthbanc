import { useQuery } from '@tanstack/react-query';
import api from '@/utils/api';
import { useLogger } from '@/context/LogtailProvider';

export interface Subscription {
    id: number;
    productName: string;
    status: boolean;
    amount: number;
    vendor: string;
    expirationDate: string;
    vendorId: number;
    createdAt: string;
    planId: number;
}

export interface SubscriptionListResponse {
    data: Subscription[];
    pageNumber?: number;
    pageSize?: number;
    pageCount?: number;
    recordCount?: number;
}

interface UseSubscriptionsOptions {
    pageNumber?: number;
    pageSize?: number;
    status?: boolean;
    vendorId?: number;
    autoFetch?: boolean;
}

export const useSubscriptions = (options: UseSubscriptionsOptions = {}) => {
    const { log } = useLogger();

    return useQuery<SubscriptionListResponse>({
        queryKey: ['subscriptions', options],
        queryFn: async () => {
            try {
                log('Fetching subscriptions', 'info', {
                    options,
                    timestamp: new Date().toISOString()
                });

                const params = new URLSearchParams({
                    pageNumber: (options.pageNumber || 1).toString(),
                    pageSize: (options.pageSize || 20).toString(),
                });

                // Add optional parameters
                if (options.status !== undefined) {
                    params.append('status', options.status.toString());
                }
                if (options.vendorId) {
                    params.append('vendorId', options.vendorId.toString());
                }

                const response = await api.get(`/Subscription/List?${params.toString()}`);

                if (response.data.code === "00") {
                    log('Subscriptions fetched successfully', 'info', {
                        subscriptionCount: response.data.data?.length || 0,
                        pagination: {
                            pageNumber: response.data.pageNumber,
                            pageCount: response.data.pageCount,
                            recordCount: response.data.recordCount
                        },
                        timestamp: new Date().toISOString()
                    });
                    return response.data;
                } else {
                    throw new Error(response.data.description || 'Failed to fetch subscriptions');
                }
            } catch (error: any) {
                log('Failed to fetch subscriptions', 'error', {
                    error: error.message,
                    options,
                    timestamp: new Date().toISOString()
                });
                throw error;
            }
        },
        staleTime: 2 * 60 * 1000, // 2 minutes - subscriptions can change frequently
        gcTime: 5 * 60 * 1000, // 5 minutes garbage collection
        enabled: options.autoFetch !== false,
        retry: 2,
    });
};

// Hook for getting a single subscription by ID
export const useSubscription = (subscriptionId: number | null) => {
    const { log } = useLogger();

    return useQuery<Subscription>({
        queryKey: ['subscription', subscriptionId],
        queryFn: async () => {
            if (!subscriptionId) {
                throw new Error('Subscription ID is required');
            }

            try {
                log('Fetching subscription details', 'info', {
                    subscriptionId,
                    timestamp: new Date().toISOString()
                });

                const response = await api.get(`/Subscription/Details/${subscriptionId}`);

                if (response.data.code === "00") {
                    log('Subscription details fetched successfully', 'info', {
                        subscriptionId,
                        productName: response.data.data?.productName,
                        status: response.data.data?.status,
                        timestamp: new Date().toISOString()
                    });
                    return response.data.data;
                } else {
                    throw new Error(response.data.description || 'Failed to fetch subscription details');
                }
            } catch (error: any) {
                log('Failed to fetch subscription details', 'error', {
                    subscriptionId,
                    error: error.message,
                    timestamp: new Date().toISOString()
                });
                throw error;
            }
        },
        staleTime: 1 * 60 * 1000, // 1 minute - subscription details can change
        gcTime: 3 * 60 * 1000, // 3 minutes garbage collection
        enabled: !!subscriptionId,
        retry: 2,
    });
};

// Hook for getting subscription statistics
export const useSubscriptionStats = () => {
    const { log } = useLogger();

    return useQuery<{
        totalSubscriptions: number;
        activeSubscriptions: number;
        inactiveSubscriptions: number;
        totalAmount: number;
    }>({
        queryKey: ['subscription-stats'],
        queryFn: async () => {
            try {
                log('Fetching subscription statistics', 'info', {
                    timestamp: new Date().toISOString()
                });

                const response = await api.get('/Subscription/Stats');

                if (response.data.code === "00") {
                    log('Subscription statistics fetched successfully', 'info', {
                        stats: response.data.data,
                        timestamp: new Date().toISOString()
                    });
                    return response.data.data;
                } else {
                    throw new Error(response.data.description || 'Failed to fetch subscription statistics');
                }
            } catch (error: any) {
                log('Failed to fetch subscription statistics', 'error', {
                    error: error.message,
                    timestamp: new Date().toISOString()
                });
                throw error;
            }
        },
        staleTime: 5 * 60 * 1000, // 5 minutes - stats don't change as frequently
        gcTime: 10 * 60 * 1000, // 10 minutes garbage collection
        retry: 2,
    });
}; 