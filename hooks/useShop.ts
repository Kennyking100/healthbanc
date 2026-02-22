import { useCallback, useEffect, useRef, useMemo } from 'react';
import { useShopStore, ShopProduct, Charge } from '@/store/shopStore';

interface UseShopOptions {
    initialFilters?: {
        category?: string;
        vendorId?: number;
        isSubscriptionOnly?: boolean;
        sortBy?: 'price_asc' | 'price_desc' | 'popularity' | 'newest';
    };
    autoFetch?: boolean;
}

export const useShop = (options: UseShopOptions = {}) => {
    const {
        products,
        stats,
        filters,
        pagination,
        isLoading,
        error,
        categories,
        vendors,
        setFilters,
        clearFilters,
        fetchProducts,
        fetchNextPage,
        refreshProducts,
        fetchCategories,
        fetchVendors
    } = useShopStore();

    const initialized = useRef(false);
    const initialFiltersApplied = useRef(false);
    const isMounted = useRef(true);

    // Initialize shop data
    useEffect(() => {
        if (initialized.current) return;
        initialized.current = true;

        const initializeShop = async () => {
            try {
                // Fetch categories and vendors in parallel
                await Promise.all([
                    fetchCategories(),
                    fetchVendors()
                ]);

                // Apply initial filters if provided and not already applied
                if (options.initialFilters && !initialFiltersApplied.current) {
                    initialFiltersApplied.current = true;
                    setFilters(options.initialFilters);
                }
                // Fetch initial products if autoFetch is true and no initial filters
                else if (options.autoFetch && !options.initialFilters) {
                    fetchProducts(1);
                }
            } catch (error) {
                console.error('Failed to initialize shop:', error);
            }
        };

        initializeShop();

        return () => {
            isMounted.current = false;
        };
    }, [fetchCategories, fetchVendors, options.initialFilters, options.autoFetch, setFilters, fetchProducts]);

    // Handle search immediately (debounce lives in SearchBar)
    const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
    const handleSearch = useCallback((query: string) => {
        if (!isMounted.current) return;
        console.log('🔎 useShop.setFilters(immediate)', { query });
        setFilters({
            searchQuery: query,
            category: undefined
        });
    }, [setFilters]);

    // Handle price range filter
    const handlePriceRange = useCallback((min: number, max: number) => {
        setFilters({ priceRange: { min, max } });
    }, [setFilters]);

    // Handle sorting
    const handleSort = useCallback((sortBy: 'price_asc' | 'price_desc' | 'popularity' | 'newest') => {
        setFilters({ sortBy });
    }, [setFilters]);

    // Handle category filter
    const handleCategoryFilter = useCallback((category: string | undefined) => {
        setFilters({ category });
    }, [setFilters]);

    // Handle vendor filter
    const handleVendorFilter = useCallback((vendorId: number | undefined) => {
        setFilters({ vendorId });
    }, [setFilters]);

    // Handle subscription type filter
    const handleSubscriptionFilter = useCallback((isSubscriptionOnly: boolean) => {
        setFilters({ isSubscriptionOnly });
    }, [setFilters]);

    // Get filtered categories with count - memoized to prevent recalculation
    const categoriesWithCount = useMemo(() => {
        const categoryCounts = products.reduce((acc, product) => {
            if (product.categoryName) {
                acc[product.categoryName] = (acc[product.categoryName] || 0) + 1;
            }
            return acc;
        }, {} as Record<string, number>);

        return categories.map(category => ({
            name: category,
            count: categoryCounts[category] || 0
        }));
    }, [categories, products]);

    // Get price range - memoized to prevent recalculation
    const priceRange = useMemo(() => {
        if (products.length === 0) return { min: 0, max: 0 };

        return products.reduce(
            (acc, product) => ({
                min: Math.min(acc.min, product.discountedPrice),
                max: Math.max(acc.max, product.retailPrice)
            }),
            { min: Infinity, max: -Infinity }
        );
    }, [products]);

    // Calculate total price including charges
    const calculateTotalPrice = useCallback((product: ShopProduct) => {
        const mandatoryChargesTotal = product.mandatoryCharges.reduce((sum: number, charge: Charge) => sum + charge.amount, 0);
        return product.discountedPrice + mandatoryChargesTotal;
    }, []);

    // Handle infinite scroll
    const handleLoadMore = useCallback(() => {
        // console.log('🔍 handleLoadMore called:', {
        //     isLoading,
        //     currentPage: pagination.pageNumber,
        //     totalPages: pagination.pageCount,
        //     canLoadMore: !isLoading && pagination.pageNumber < pagination.pageCount
        // });
        if (!isLoading && pagination.pageNumber < pagination.pageCount) {
            // console.log('🔍 Fetching next page');
            fetchNextPage();
        } else {
            // console.log('🔍 Not fetching - conditions not met');
        }
    }, [isLoading, pagination.pageNumber, pagination.pageCount, fetchNextPage]);

    // Cleanup (kept for future safety)
    useEffect(() => {
        return () => {
            if (searchTimeout.current) {
                clearTimeout(searchTimeout.current);
                searchTimeout.current = null;
            }
        };
    }, []);

    return {
        // Data
        products,
        stats,
        filters,
        pagination,
        isLoading,
        error,
        categories: categoriesWithCount,
        vendors,
        priceRange,

        // Actions
        handleSearch,
        handlePriceRange,
        handleSort,
        handleCategoryFilter,
        handleVendorFilter,
        handleSubscriptionFilter,
        handleLoadMore,
        clearFilters,
        refreshProducts,
        calculateTotalPrice
    };
}; 