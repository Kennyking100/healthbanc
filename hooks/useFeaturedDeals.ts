import { useCallback, useState, useEffect } from 'react';
import { Plan } from '@/store/recommendationStore';
import api from '@/utils/api';
import { useLogger } from '@/context/LogtailProvider';

interface UseFeaturedDealsOptions {
    serviceId?: number;
    pageNumber?: number;
    pageSize?: number;
    searchText?: string;
    category?: string;
    includeExpiring?: boolean;
}

interface PaginationData {
    currentPage: number;
    totalPages: number;
    totalRecords: number;
    pageSize: number;
}

interface UseFeaturedDealsReturn {
    deals: Plan[];
    isLoading: boolean;
    error: string | null;
    pagination: PaginationData;
    refresh: (page?: number) => Promise<void>;
    fetchNextPage: () => Promise<void>;
}

export const useFeaturedDeals = (options: UseFeaturedDealsOptions = {}): UseFeaturedDealsReturn => {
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

    const fetchFeaturedDeals = useCallback(async (page?: number) => {
        setIsLoading(true);
        setError(null);

        try {
            log('Fetching featured deals', 'info', { options, page });

            const response = await api.get('/Plan/FeaturedDeals', {
                params: {
                    serviceId: options.serviceId,
                    pageNumber: page || options.pageNumber || 1,
                    pageSize: options.pageSize || 10,
                    searchText: options.searchText,
                    category: options.category,
                    includeExpiring: options.includeExpiring
                }
            });

            if (response.data.code === "00") {
                setDeals(response.data.data);
                setPagination({
                    currentPage: response.data.pageNumber,
                    totalPages: response.data.pageCount,
                    totalRecords: response.data.recordCount,
                    pageSize: response.data.pageSize
                });
                log('Featured deals fetched successfully', 'info', {
                    dealsCount: response.data.data?.length,
                    pagination: response.data
                });
            } else {
                throw new Error(response.data.description);
            }
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to fetch featured deals';
            setError(errorMessage);
            log('Failed to fetch featured deals', 'error', { error: errorMessage });
        } finally {
            setIsLoading(false);
        }
    }, [options.serviceId, options.pageSize, options.searchText, options.category, options.includeExpiring]);

    const fetchNextPage = useCallback(async () => {
        if (isLoading || pagination.currentPage >= pagination.totalPages) return;
        await fetchFeaturedDeals(pagination.currentPage + 1);
    }, [isLoading, pagination.currentPage, pagination.totalPages, fetchFeaturedDeals]);

    // Initial fetch
    useEffect(() => {
        fetchFeaturedDeals();
    }, [fetchFeaturedDeals]);

    return {
        deals,
        isLoading,
        error,
        pagination,
        refresh: fetchFeaturedDeals,
        fetchNextPage
    };
}; 