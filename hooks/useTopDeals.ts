import { useCallback, useState, useEffect } from 'react';
import { Plan } from '@/store/recommendationStore';
import api from '@/utils/api';
import { useLogger } from '@/context/LogtailProvider';

interface UseTopDealsOptions {
    serviceId?: number;
    pageNumber?: number;
    pageSize?: number;
    searchText?: string;
    minDiscountPercentage?: number;
}

interface PaginationData {
    currentPage: number;
    totalPages: number;
    totalRecords: number;
    pageSize: number;
}

interface UseTopDealsReturn {
    deals: Plan[];
    isLoading: boolean;
    error: string | null;
    pagination: PaginationData;
    refresh: (page?: number) => Promise<void>;
    fetchNextPage: () => Promise<void>;
}

export const useTopDeals = (options: UseTopDealsOptions = {}): UseTopDealsReturn => {
    const { log } = useLogger();
    const [deals, setDeals] = useState<Plan[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pagination, setPagination] = useState<PaginationData>({
        currentPage: 1,
        totalPages: 1,
        totalRecords: 0,
        pageSize: options.pageSize || 10
    });

    const fetchTopDeals = useCallback(async (page?: number) => {
        setIsLoading(true);
        setError(null);

        try {
            log('Fetching top deals', 'info', { options, page });
            const response = await api.get('/TopDiscounts/AllTopDiscounts', {
                params: {
                    serviceId: options.serviceId,
                    pageNumber: page || options.pageNumber || 1,
                    pageSize: options.pageSize || 10,
                    searchText: options.searchText,
                    minDiscountPercentage: options.minDiscountPercentage || 20
                }
            });

            console.log('top deals', response)

            if (response.data.code === "00") {
                setDeals(response.data.data);
                setPagination({
                    currentPage: response.data.pageNumber,
                    totalPages: response.data.pageCount,
                    totalRecords: response.data.recordCount,
                    pageSize: response.data.pageSize
                });
                log('Top deals fetched successfully', 'info', {
                    dealsCount: response.data.data?.length,
                    pagination: response.data
                });
            } else {
                throw new Error(response.data.description);
            }
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to fetch top deals';
            setError(errorMessage);
            log('Failed to fetch top deals', 'error', { error: errorMessage });
        } finally {
            setIsLoading(false);
        }
    }, [options.serviceId, options.pageSize, options.searchText, options.minDiscountPercentage]);

    const fetchNextPage = useCallback(async () => {
        if (isLoading || pagination.currentPage >= pagination.totalPages) return;
        await fetchTopDeals(pagination.currentPage + 1);
    }, [isLoading, pagination.currentPage, pagination.totalPages, fetchTopDeals]);

    // Initial fetch
    useEffect(() => {
        fetchTopDeals();
    }, [fetchTopDeals]);

    return {
        deals,
        isLoading,
        error,
        pagination,
        refresh: fetchTopDeals,
        fetchNextPage
    };
}; 