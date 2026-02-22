import { useEffect, useCallback, useState } from 'react';
import { Plan } from '@/store/recommendationStore';
import api from '@/utils/api';
import { useLogger } from '@/context/LogtailProvider';

interface UseRecommendationsOptions {
    // API parameters (matching your API spec)
    vendorId?: number;
    planId?: number;
    pageNumber?: number;
    pageSize?: number;
    searchText?: string;

    // Client-side filters (not sent to API)
    category?: string;
    isSubscription?: boolean;
    sortByPrice?: 'asc' | 'desc';
    onlyDiscounted?: boolean;
}

interface PaginationData {
    currentPage: number;
    totalPages: number;
    totalRecords: number;
    pageSize: number;
}

interface UseRecommendationsReturn {
    plans: Plan[];
    isLoading: boolean;
    error: string | null;
    pagination: PaginationData;
    refresh: (page?: number) => Promise<void>;
    fetchNextPage: () => Promise<void>;
    handlePriceRange: (min: number, max: number) => void;
}

export const useRecommendations = (options: UseRecommendationsOptions = {}): UseRecommendationsReturn => {
    const { log } = useLogger();
    const [plans, setPlans] = useState<Plan[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pagination, setPagination] = useState<PaginationData>({
        currentPage: 1,
        totalPages: 1,
        totalRecords: 0,
        pageSize: options.pageSize || 10
    });

    // Add price range filter state
    const [priceRange, setPriceRange] = useState<{ min: number; max: number } | null>(null);

    // Add handlePriceRange function
    const handlePriceRange = useCallback((min: number, max: number) => {
        setPriceRange({ min, max });
        // Reset to first page when filter changes
        setPagination(prev => ({ ...prev, currentPage: 1 }));
    }, []);

    const fetchPlans = useCallback(async (page?: number) => {
        setIsLoading(true);
        setError(null);

        try {
            // Use provided page or default to 1 (ignore options.pageNumber for pagination)
            const currentPage = page ?? 1;

            log('Fetching personalized plans', 'info', { options, page: currentPage });

            // Only send parameters that match your API spec
            const apiParams: Record<string, any> = {
                pageNumber: currentPage,
                pageSize: options.pageSize || 10,
            };

            // Add optional parameters only if they exist
            if (options.vendorId !== undefined) apiParams.vendorId = options.vendorId;
            if (options.planId !== undefined) apiParams.planId = options.planId;
            if (options.searchText !== undefined && options.searchText !== '') {
                apiParams.searchText = options.searchText;
            }

            const response = await api.get('/Plan/PersonalizedPlanList', {
                params: apiParams
            });

            console.log('API Response:', response.data);
            console.log('Request params:', apiParams);

            if (response.data.code === "00") {
                let processedPlans = [...response.data.data];

                // Apply price range filter
                if (priceRange) {
                    processedPlans = processedPlans.filter(plan =>
                        plan.price >= priceRange.min && plan.price <= priceRange.max
                    );
                }

                // Apply client-side filters
                if (options.category) {
                    processedPlans = processedPlans.filter(plan =>
                        plan.categoryName?.toLowerCase().includes(options.category!.toLowerCase())
                    );
                }

                // if (options.isSubscription !== undefined) {
                //     processedPlans = processedPlans.filter(plan =>
                //         plan.isSubscription === options.isSubscription
                //     );
                // }

                // if (options.onlyDiscounted) {
                //     processedPlans = processedPlans.filter(plan =>
                //         plan.originalPrice && plan.originalPrice > plan.price
                //     );
                // }

                // Apply sorting if specified
                if (options.sortByPrice) {
                    processedPlans.sort((a, b) => {
                        const comparison = a.price - b.price;
                        return options.sortByPrice === 'asc' ? comparison : -comparison;
                    });
                }

                // If it's the first page, replace plans. Otherwise, append
                setPlans(prevPlans =>
                    currentPage === 1 ? processedPlans : [...prevPlans, ...processedPlans]
                );

                setPagination({
                    currentPage: response.data.pageNumber || currentPage,
                    totalPages: response.data.pageCount || 1,
                    totalRecords: response.data.recordCount || 0,
                    pageSize: response.data.pageSize || (options.pageSize || 10)
                });

                log('Plans fetched successfully', 'info', {
                    plansCount: processedPlans.length,
                    totalFromAPI: response.data.data?.length || 0,
                    pagination: {
                        currentPage: response.data.pageNumber,
                        totalPages: response.data.pageCount,
                        totalRecords: response.data.recordCount
                    }
                });
            } else {
                throw new Error(response.data.description || 'Failed to fetch plans');
            }
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to fetch plans';
            setError(errorMessage);
            log('Failed to fetch plans', 'error', {
                error: errorMessage,
                params: {
                    vendorId: options.vendorId,
                    planId: options.planId,
                    pageSize: options.pageSize,
                    searchText: options.searchText
                }
            });
        } finally {
            setIsLoading(false);
        }
    }, [
        options.vendorId,
        options.planId,
        options.pageSize,
        options.searchText,
        options.category,
        options.isSubscription,
        options.onlyDiscounted,
        options.sortByPrice,
        priceRange,
        log
    ]);

    const fetchNextPage = useCallback(async () => {
        if (isLoading || pagination.currentPage >= pagination.totalPages) {
            log('Cannot fetch next page', 'warn', {
                isLoading,
                currentPage: pagination.currentPage,
                totalPages: pagination.totalPages
            });
            return;
        }
        await fetchPlans(pagination.currentPage + 1);
    }, [isLoading, pagination.currentPage, pagination.totalPages, fetchPlans, log]);

    // Initial fetch
    useEffect(() => {
        fetchPlans(1); // Always start from page 1
    }, [fetchPlans]);

    return {
        plans,
        isLoading,
        error,
        pagination,
        refresh: fetchPlans,
        fetchNextPage,
        handlePriceRange
    };
};