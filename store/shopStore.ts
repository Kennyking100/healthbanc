import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '@/utils/api';
import { useLogger } from '@/context/LogtailProvider';

export interface ShopFilters {
    category?: string;
    vendorId?: number;
    searchQuery?: string;
    sortBy?: 'price_asc' | 'price_desc' | 'popularity' | 'newest';
    isSubscriptionOnly?: boolean;
    priceRange?: {
        min: number;
        max: number;
    };
}

export interface PlanDescription {
    id: number;
    name: string;
    createdAt: string;
}

export interface Charge {
    name: string;
    id: number;
    amount: number;
    vendorId: number;
}

export interface ShopProduct {
    productName: string;
    productID: number;
    vendor: string;
    retailPrice: number;
    discountedPrice: number;
    status: 'Active' | 'Inactive';
    vendorId: number;
    categoryId: number;
    subCategoryId: number | null;
    availableForSubscription: boolean;
    planDescriptions: PlanDescription[];
    mandatoryCharges: Charge[];
    optionalCharges: Charge[];
    images: string[];
    subscriptionDuration: number;
    categoryName: string;
    subCategoryName: string;
    timeLine: number;
    timePeriods: number;
    tag: string;
    price: number;
}

interface ShopStats {
    totalProducts: number;
    totalActiveProducts: number;
    totalInactiveProducts: number;
}

interface ShopPagination {
    pageNumber: number;
    pageSize: number;
    pageCount: number;
    recordCount: number;
}

interface ShopState {
    products: ShopProduct[];
    stats: ShopStats;
    filters: ShopFilters;
    pagination: ShopPagination;
    isLoading: boolean;
    error: string | null;
    categories: string[];
    vendors: Array<{ id: number; name: string; category: string; productCount?: number }>;

    // Request tracking for race condition prevention
    currentRequestId: string | null;
    abortController: AbortController | null;

    // Actions
    setFilters: (filters: Partial<ShopFilters>) => void;
    clearFilters: () => void;
    fetchProducts: (page?: number) => Promise<void>;
    fetchNextPage: () => Promise<void>;
    refreshProducts: () => Promise<void>;
    fetchCategories: () => Promise<void>;
    fetchVendors: () => Promise<void>;
}

export const useShopStore = create<ShopState>()(
    persist(
        (set, get) => ({
            products: [],
            stats: {
                totalProducts: 0,
                totalActiveProducts: 0,
                totalInactiveProducts: 0
            },
            filters: {},
            pagination: {
                pageNumber: 1,
                pageSize: 20,
                pageCount: 1,
                recordCount: 0
            },
            isLoading: false,
            error: null,
            categories: [],
            vendors: [],

            // Add request tracking for race condition prevention
            currentRequestId: null as string | null,
            abortController: null as AbortController | null,

            setFilters: (newFilters) => {
                const currentFilters = get().filters;
                console.log('🔎 store.setFilters(input):', { newFilters, currentFilters });
                const hasSignificantChanges = Object.keys(newFilters).some(key => {
                    const newValue = newFilters[key as keyof ShopFilters];
                    const currentValue = currentFilters[key as keyof ShopFilters];
                    if (key === 'priceRange') {
                        return JSON.stringify(newValue) !== JSON.stringify(currentValue);
                    }
                    return newValue !== currentValue;
                });

                // Check if vendor filter is changing - if so, clear products to avoid stale data
                const isVendorFilterChanging = 'vendorId' in newFilters &&
                    newFilters.vendorId !== currentFilters.vendorId;

                // Cancel any in-flight request when filters change significantly
                if (hasSignificantChanges && get().abortController) {
                    console.log('🔎 store.setFilters: Aborting previous request due to filter change');
                    get().abortController!.abort();
                }

                // Generate new request ID for this filter update
                const newRequestId = Date.now().toString() + Math.random().toString(36).substr(2, 9);

                set((state) => ({
                    filters: { ...state.filters, ...newFilters },
                    // Only reset pageNumber, keep pageCount from previous state to avoid showing "end" prematurely
                    pagination: { ...state.pagination, pageNumber: 1 },
                    // Clear products when vendor filter changes to prevent showing stale data
                    products: isVendorFilterChanging ? [] : state.products,
                    // Update request tracking
                    currentRequestId: newRequestId,
                    abortController: null // Will be set in fetchProducts
                }));

                console.log('🔎 store.setFilters(state-updated):', { hasSignificantChanges, nextFilters: { ...get().filters } });
                // Always fetch after filter update so search reliably hits API
                get().fetchProducts(1);
            },

            clearFilters: () => {
                set({ filters: {} });
                get().fetchProducts(1);
            },

            fetchProducts: async (page = 1) => {
                const state = get();
                const { filters, currentRequestId } = state;

                // Create AbortController for this request
                const abortController = new AbortController();

                // console.log('🔍 fetchProducts starting for page:', page, 'current isLoading:', state.isLoading);
                try {
                    set({ isLoading: true, error: null, abortController });

                    const params = new URLSearchParams({
                        PageNumber: page.toString(),
                        pageSize: state.pagination.pageSize.toString(),
                    });

                    // Forward remote filters
                    if (typeof filters.vendorId === 'number') {
                        params.set('VendorId', String(filters.vendorId));
                    }
                    if (filters.category && filters.category.trim().length > 0) {
                        params.set('Category', filters.category.trim());
                        console.log('🔍 Adding category filter:', filters.category);
                    } else {
                        console.log('🔍 No category filter - searching across all categories');
                    }
                    if (filters.searchQuery && filters.searchQuery.trim().length > 0) {
                        params.set('SearchText', filters.searchQuery.trim());
                        console.log('🔍 Adding search query:', filters.searchQuery);
                    }

                    const path = `/Plan/UserPlanList?${params.toString()}`;
                    const baseURL = (api as any)?.defaults?.baseURL || '';
                    const fullUrl = `${baseURL}${path}`;
                    console.log('🔗 Fetching products', {
                        url: fullUrl,
                        query: params.toString(),
                        filters,
                        categoryFilter: filters.category,
                        searchQuery: filters.searchQuery
                    });

                    const response = await api.get(path, {
                        signal: abortController.signal
                    });

                    // Check if this request is still the current one (not aborted/stale)
                    const currentState = get();
                    if (currentState.currentRequestId !== currentRequestId) {
                        console.log('🔍 fetchProducts: Ignoring stale response for request:', currentRequestId, 'current:', currentState.currentRequestId);
                        return;
                    }

                    // console.log('API Response:', {
                    //     url: path,
                    //     filters: filters,
                    //     responseData: response.data,
                    //     productsCount: response.data?.data?.allProducts?.length || 0,
                    //     totalProducts: response.data?.data?.totalProducts || 0,
                    //     pageInfo: {
                    //         pageNumber: response.data?.pageNumber,
                    //         pageSize: response.data?.pageSize,
                    //         pageCount: response.data?.pageCount,
                    //         recordCount: response.data?.recordCount
                    //     }
                    // });
                    console.log("response.data", response)

                    if (response.data.code === "00") {

                        const { data, pageNumber, pageSize, pageCount, recordCount } = response.data;
                        const allProducts = data as ShopProduct[];
                        console.log('all products', allProducts)

                        // Extract unique categories and vendors from products
                        const uniqueCategories = Array.from(new Set(allProducts.map(p => p.categoryName || 'More')));
                        const vendorMap = new Map<number, { id: number; name: string; category: string }>();
                        allProducts.forEach(p => {
                            if (!vendorMap.has(p.vendorId)) {
                                vendorMap.set(p.vendorId, {
                                    id: p.vendorId,
                                    name: p.vendor,
                                    category: p.categoryName || 'More'
                                });
                            }
                        });
                        const uniqueVendors = Array.from(vendorMap.values());

                        set((state) => {
                            // Double-check request is still current before updating state
                            if (state.currentRequestId !== currentRequestId) {
                                console.log('🔍 fetchProducts: Ignoring stale state update for request:', currentRequestId, 'current:', state.currentRequestId);
                                return state;
                            }

                            const newProducts = pageNumber === 1 ? allProducts : [...state.products, ...allProducts];
                            return {
                                products: newProducts,
                                stats: {
                                    totalProducts: data.totalProducts,
                                    totalActiveProducts: data.totalActiveProducts,
                                    totalInactiveProducts: data.totalInactiveProducts
                                },
                                pagination: {
                                    pageNumber,
                                    pageSize,
                                    pageCount,
                                    recordCount
                                },
                                // Update categories and vendors from the products data
                                categories: uniqueCategories,
                                vendors: uniqueVendors,
                                error: null,
                                abortController: null // Clear abort controller after successful response
                            };
                        });
                    } else {
                        set((state) => ({
                            ...state,
                            error: response.data.description || 'Failed to fetch products',
                            abortController: null
                        }));
                    }
                } catch (error) {
                    // Check if this was an aborted request
                    if (error instanceof Error && error.name === 'AbortError') {
                        console.log('🔍 fetchProducts: Request was aborted for request:', currentRequestId);
                        // Don't set error state for aborted requests
                        set((state) => ({
                            ...state,
                            abortController: null
                        }));
                        return;
                    }

                    set((state) => ({
                        ...state,
                        error: error instanceof Error ? error.message : 'An error occurred while fetching products',
                        abortController: null
                    }));
                } finally {
                    // Only set loading to false if this request is still current
                    const currentState = get();
                    if (currentState.currentRequestId === currentRequestId) {
                        // console.log('🔍 fetchProducts completed for page:', page, 'setting isLoading to false');
                        set({ isLoading: false });
                    }
                }
            },

            fetchNextPage: async () => {
                const { pagination, isLoading } = get();
                // console.log('🔍 fetchNextPage called:', {
                //     isLoading,
                //     currentPage: pagination.pageNumber,
                //     totalPages: pagination.pageCount,
                //     canFetch: !isLoading && pagination.pageNumber < pagination.pageCount
                // });
                if (isLoading || pagination.pageNumber >= pagination.pageCount) {
                    // console.log('🔍 fetchNextPage blocked - conditions not met');
                    return;
                }
                // console.log('🔍 fetchNextPage proceeding to fetch page', pagination.pageNumber + 1);
                await get().fetchProducts(pagination.pageNumber + 1);
            },

            refreshProducts: async () => {
                await get().fetchProducts(1);
            },

            // Remove the separate category and vendor fetch functions since we're getting them from products
            fetchCategories: async () => {
                await get().fetchProducts(1);
            },

            fetchVendors: async () => {
                await get().fetchProducts(1);
            }
        }),
        {
            name: 'shop-store',
            storage: createJSONStorage(() => AsyncStorage),
        }
    )
); 