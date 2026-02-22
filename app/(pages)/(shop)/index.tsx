// App.js - Updated with navigation state and mock products
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, StyleSheet, SafeAreaView, StatusBar, ActivityIndicator, FlatList, TouchableOpacity, Text } from 'react-native';
import SearchBar from '@/components/SearchBar';
import CategoryTabs from '@/components/CategoryTabs';
import ShopList from '@/components/ShopList';
import VendorProducts from '@/components/VendorProducts';
import Header from '@/components/ui/header';
import { useShop } from '@/hooks/useShop';
import { useTheme } from '@/context/ThemeContext';
import NotificationModal from '@/components/NotificationModal';
// import messaging from '@react-native-firebase/messaging';
import { useLogger } from '@/context/LogtailProvider';
import ProductCard from '../../../components/ProductCard';
import { router } from 'expo-router';
import EmptyState from '@/app/components/EmptyState';
import BottomLoader from '@/components/BottomLoader';
import { useServiceList, ServiceSubCategory } from '@/hooks/useServices';
import { useAllVendors } from '@/hooks/useVendors';

interface ShopProduct {
    productID: number;
    productName: string;
    price: number;
    discountedPrice?: number;
    images: string[];
    vendorId: number;
    vendor: string;
    categoryName?: string;
}

const Shop = () => {
    const { theme, isDark } = useTheme();
    const colors = theme.colors;
    // State to track which screen to show (shop list or vendor products)
    const [selectedVendor, setSelectedVendor] = useState<{ id: number; name: string; category: string } | null>(null);
    const [selectedCategory, setSelectedCategory] = useState('Fitness');
    const [searchQuery, setSearchQuery] = useState('');
    const [modalVisible, setModalVisible] = useState(false);
    const [notification, setNotification] = useState<{ title?: string; body?: string } | null>(null);
    const [searchResetKey, setSearchResetKey] = useState(0); // Key to reset search input
    const { log } = useLogger();

    // Memoize the initial filters to prevent recreation on every render
    const initialFilters = useMemo(() => ({
        sortBy: 'newest' as const,
        category: selectedCategory
    }), [selectedCategory]);

    const {
        products,
        stats,
        filters,
        pagination,
        isLoading,
        error,
        vendors,
        handleSearch,
        handlePriceRange,
        handleSort,
        handleCategoryFilter,
        handleVendorFilter,
        handleLoadMore,
        refreshProducts,
        clearFilters
    } = useShop({
        autoFetch: true,
        initialFilters
    });

    // Check if any filters are active
    const hasActiveFilters = useMemo(() => {
        return (
            (filters.priceRange?.min && filters.priceRange.min > 0) ||
            (filters.priceRange?.max && filters.priceRange.max < Infinity) ||
            filters.searchQuery ||
            filters.category !== 'Fitness' ||
            filters.vendorId
        );
    }, [filters]);

    log('Products', 'info', {
        // products: products,
        stats: stats,
        filters: filters,
        pagination: pagination,
        isLoading: isLoading,
        error: error
    });

    // console.log('🔍 Products:', products);
    // console.log('🔍 Products:', products);
    // Mock data for categories (we'll keep this until we have real categories from the API)
    const localCategories = useMemo(() => [
        { id: 1, name: 'Fitness', icon: 'fitness' },
        { id: 2, name: 'Healthy Nutrition', icon: 'nutrition' },
        { id: 3, name: 'Diagnostics', icon: 'diagnostics' },
        { id: 4, name: 'Spa', icon: 'spa' },
        { id: 5, name: 'Wellness & Relaxation', icon: 'wellness' },
        { id: 6, name: 'Healthbanc Hub', icon: 'like' },
        { id: 7, name: 'Others', icon: 'others' },
    ], []);

    // Fetch remote categories
    const { data: serviceListData, isLoading: isLoadingServices } = useServiceList();

    // console.log('🔍 Service List Data:', serviceListData);
    // Filter local categories by remote data names and merge details
    const categories = useMemo(() => {
        const remoteByName = new Map<string, { id: number | null; subCategories: ServiceSubCategory[] | null }>();
        for (const s of (serviceListData?.data ?? [])) {
            const name = (s?.name ?? '').trim();
            if (!name) continue;
            remoteByName.set(name, {
                id: typeof s?.id === 'number' ? s.id : null,
                subCategories: Array.isArray(s?.subCategories) ? s.subCategories : null,
            });
        }
        const merged = localCategories
            .filter((c) => remoteByName.has(c.name))
            .map((c) => {
                const remote = remoteByName.get(c.name);
                return {
                    ...c,
                    id: remote?.id ?? c.id,
                    subCategories: remote?.subCategories ?? null,
                    isActive: selectedCategory === c.name,
                } as typeof c & { subCategories: ServiceSubCategory[] | null };
            });
        return merged;
    }, [localCategories, serviceListData?.data, selectedCategory]);

    // If the current selectedCategory is not present in merged categories, select the first available
    useEffect(() => {
        // Only auto-select a category when NOT actively searching
        if (searchQuery) return;
        if (categories.length > 0 && !categories.some((c) => c.name === selectedCategory)) {
            const next = categories[0]?.name;
            if (next) {
                setSelectedCategory(next);
                handleCategoryFilter(next);
            }
        }
    }, [categories, selectedCategory, handleCategoryFilter, searchQuery]);

    // console.log('🔍 Categories:', categories);

    // Fetch vendors for selected category via remote id
    const selectedCategoryRemoteId = useMemo(() => categories.find(c => c.name === selectedCategory)?.id ?? undefined, [categories, selectedCategory]);
    const selectedSubCategoryRemoteName = selectedCategory
    const { data: vendorsData, isLoading: isLoadingVendors } = useAllVendors({ Category: selectedSubCategoryRemoteName ? String(selectedSubCategoryRemoteName) : undefined });
    const vendorsFromApi = vendorsData?.data?.vendors ?? [];
    // console.log('🔍 Vendors From Api:', vendorsFromApi);

    // useEffect(() => {
    //     const unsubscribe = messaging().onMessage(async remoteMessage => {
    //         setNotification(remoteMessage.notification ?? { title: 'Notification', body: 'You have a new notification.' });
    //         setModalVisible(true);
    //     });
    //     return unsubscribe;
    // }, []);

    // Helper function to get the correct price for filtering
    const getProductPrice = useCallback((product: ShopProduct) => {
        // Prefer discountedPrice when valid, otherwise fallback to price or retailPrice
        const discounted = Number(product.discountedPrice);
        const base = Number(product.price ?? (product as any).retailPrice);
        if (Number.isFinite(discounted) && discounted > 0) return discounted;
        if (Number.isFinite(base)) return base;
        return 0;
    }, []);

    // Filter products based on selected vendor, category, and search
    const filteredProducts = useMemo(() => {
        if (!products) return [];

        const pr = filters.priceRange;
        const min = Number(pr?.min ?? 0);
        const max = Number(pr?.max ?? Infinity);
        // Debug current filter bounds
        if (pr) {
            console.log('🧪 Price filter bounds ->', { min, max, raw: pr });
        }

        const filtered = products.filter(product => {
            const matchesVendor = selectedVendor ? product.vendorId === selectedVendor.id : true;
            const matchesSearch = searchQuery
                ? (() => {
                    const query = String(searchQuery || '').toLowerCase();
                    const name = String((product as any).productName || (product as any).name || '').toLowerCase();
                    const vendorName = String((product as any).vendor || (product as any).vendorName || '').toLowerCase();
                    return name.includes(query) || vendorName.includes(query);
                })()
                : true;

            // Apply price filtering if filters are set
            const productPrice = product.discountedPrice || product.retailPrice || product.price;
            const matchesPrice = !filters.priceRange || (
                (!Number.isFinite(min) || productPrice >= min) &&
                (!Number.isFinite(max) || productPrice <= max)
            );

            if (filters.priceRange) {
                console.log('🧪 Product check', {
                    id: product.productID,
                    name: product.productName,
                    price: productPrice,
                    pass: matchesPrice
                });
            }

            return matchesVendor && matchesSearch && matchesPrice;
        });

        return filtered;
    }, [products, selectedVendor?.id, selectedCategory, searchQuery, categories, filters.priceRange, getProductPrice]);

    // Build vendor list from API only (no fallback from plans)
    const filteredVendors = useMemo(() => {
        return (vendorsFromApi ?? []).map(v => ({
            id: v.id,
            name: v.vendorName,
            category: selectedCategory,
            productCount: typeof v.noOfProducts === 'number' ? v.noOfProducts : 0,
        }));
    }, [vendorsFromApi, selectedCategory]);

    //  console.log('🔍 Filtered Vendors:', filteredVendors);

    const handleVendorSelect = useCallback((vendor: { id: number; name: string; category: string }) => {
        // Clear any active search so backend results aren't constrained by stale SearchText
        setSearchQuery('');
        handleSearch('');
        setSelectedVendor(vendor);
        handleVendorFilter(vendor.id);
    }, [handleVendorFilter, handleSearch, selectedVendor, products]);

    const handleBackToVendors = useCallback(() => {
        setSelectedVendor(null);
        handleVendorFilter(undefined);
    }, [handleVendorFilter]);

    const handleSearchChange = useCallback((query: string) => {
        setSearchQuery(query);
        if (!selectedVendor) {
            if (query.trim().length > 0) {
                // Clear category selection when searching to search across all categories
                setSelectedCategory('');
                console.log('🔍 Search started - clearing category filter');
            } else {
                // Restore default category when search is cleared
                setSelectedCategory('Fitness');
                console.log('🔍 Search cleared - restoring Fitness category');
            }
            handleSearch(query);
        }
    }, [selectedVendor, handleSearch, setSelectedCategory]);

    // Use SearchBar's debounce; call our handler directly
    const onSearchInput = useCallback((query: string) => {
        console.log('🔎 Shop.onSearchInput', { query, hasVendor: !!selectedVendor });
        handleSearchChange(query);
    }, [handleSearchChange, selectedVendor]);

    const handleCategorySelect = useCallback((category: string) => {
        // Clear search when switching categories
        setSearchQuery('');
        handleSearch('');
        setSelectedCategory(category);
        handleCategoryFilter(category);
        setSelectedVendor(null);
    }, [handleCategoryFilter, handleSearch]);

    // Handle filter application
    const handleApplyFilters = useCallback((filters: any) => {
        if (filters.priceRange) {
            const min = parseFloat(filters.priceRange.min) || 0;
            const max = parseFloat(filters.priceRange.max) || Infinity;
            handlePriceRange(min, max);
        }
    }, [handlePriceRange]);

    // Clear search when filters are applied to ensure API filters are used
    const handleApplyFiltersWithSearchClear = useCallback((filters: any) => {
        setSearchQuery(''); // Clear search to use API filtering
        handleApplyFilters(filters);
    }, [handleApplyFilters]);

    // Memoize the reset function to prevent recreation
    const handleResetToFitness = useCallback(() => {
        setSearchQuery('');
        setSelectedCategory('Fitness');
        setSelectedVendor(null);
        // Reset all filters
        handlePriceRange(0, Infinity);
        handleCategoryFilter('Fitness');
        handleVendorFilter(undefined);
        // Clear all filters from the store
        clearFilters();
        // Reset search input by incrementing the key
        console.log('🔍 Clearing search input via resetKey');
        setSearchResetKey(prev => prev + 1);
    }, [handlePriceRange, handleCategoryFilter, handleVendorFilter, clearFilters, setSearchResetKey]);

    const renderContent = useCallback(() => {
        // Check if we have products and are loading more, or if this is initial load
        const hasProducts = products && products.length > 0;
        const hasFilteredProducts = filteredProducts && filteredProducts.length > 0;
        const isFetchingInitial = isLoading && !hasProducts;
        const isFetchingMore = isLoading && hasProducts;

        // For vendor view, check if we're in initial loading state (no filtered products yet)
        const isVendorInitialLoading = selectedVendor && !hasFilteredProducts && isLoading;

        // Debug logging
        // console.log('🔍 Loading states:', {
        //     isLoading,
        //     hasProducts,
        //     hasFilteredProducts,
        //     isFetchingInitial,
        //     isFetchingMore,
        //     isVendorInitialLoading,
        //     productsLength: products?.length || 0,
        //     filteredProductsLength: filteredProducts?.length || 0,
        //     pagination: pagination
        // });

        // Only show full loading state for initial load or when loading vendors
        // But don't show it for vendor view if we're just waiting for filtered results
        if ((isFetchingInitial && !selectedVendor) || isLoadingVendors) {
            return <ActivityIndicator size="large" color={colors.primary} style={{ backgroundColor: colors.white, paddingBottom: 300, }} />;
        }

        if (selectedVendor) {
            return (
                <VendorProducts
                    vendor={selectedVendor}
                    products={filteredProducts}
                    onBackPress={handleBackToVendors}
                    searchQuery={searchQuery}
                    onLoadMore={handleLoadMore}
                    onRefresh={refreshProducts}
                    refreshing={isVendorInitialLoading || isFetchingInitial}
                    hasMorePages={pagination.pageNumber < pagination.pageCount}
                    isLoadingMore={isFetchingMore}
                    isLoading={isVendorInitialLoading || isLoading}
                />
            );
        }

        if (searchQuery) {
            if (filteredProducts.length === 0 && !isFetchingMore) {
                return (
                    <EmptyState
                        title="No product here yet"
                        subtitle="Browse through other categories for more products"
                        buttonText="Continue Shopping"
                        onButtonPress={handleResetToFitness}
                    />
                );
            }
            return (
                <FlatList
                    data={filteredProducts}
                    keyExtractor={(item) => {
                        // Search results use 'id', vendor products use 'productID'
                        return ((item as any)?.id || item?.productID || 'search-fallback').toString();
                    }}
                    renderItem={({ item }) => (
                        <ProductCard
                            product={{
                                id: (item as any)?.id || item?.productID,
                                productName: (item as any)?.name || (item as any)?.productName,
                                price: Number((item as any).price ?? (item as any).retailPrice) || 0,
                                discountedPrice: Number((item as any).discountedPrice ?? 0) || 0,
                                image: (item as any).images?.[0] ?? (item as any).imageURL
                            }}
                            onPress={() => {
                                router.push(`/product-details?planId=${(item as any)?.id || item?.productID}`);
                            }}
                        />
                    )}
                    numColumns={2}
                    columnWrapperStyle={{ gap: 0 }}
                    contentContainerStyle={styles.productGrid}
                    showsVerticalScrollIndicator={false}
                    onEndReached={() => {
                        if (pagination.pageNumber < pagination.pageCount && !isFetchingMore) {
                            handleLoadMore();
                        }
                    }}
                    onEndReachedThreshold={0.5}
                    refreshing={isFetchingInitial}
                    onRefresh={refreshProducts}
                    ListFooterComponent={() => (
                        <View style={styles.loadingFooter}>
                            {isFetchingMore ? (
                                <BottomLoader />
                            ) : pagination.pageNumber < pagination.pageCount ? (
                                <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Scroll to load more</Text>
                            ) : (
                                <Text style={[styles.loadingText, { color: colors.textSecondary }]}>You’ve reached the end</Text>
                            )}
                        </View>
                    )}
                />
            );
        }

        if (filteredVendors.length > 0) {
            return (
                <ShopList
                    shops={filteredVendors}
                    onVendorSelect={handleVendorSelect}
                />
            );
        }

        return (
            <EmptyState
                title="No product here yet"
                subtitle="Browse through other categories for more products"
                buttonText="Continue Shopping"
                onButtonPress={handleResetToFitness}
            />
        );
    }, [
        isLoading,
        isLoadingVendors,
        colors.primary,
        selectedVendor,
        filteredProducts,
        handleBackToVendors,
        searchQuery,
        filteredVendors,
        handleVendorSelect,
        handleResetToFitness,
        products,
        pagination,
        handleLoadMore,
        colors.textSecondary,
        styles.loadingFooter,
        styles.loadingText
    ]);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.white }]}>
            <StatusBar barStyle="dark-content" />
            <Header title="Shop" />
            <View style={styles.searchContainer}>
                <SearchBar
                    onSearch={onSearchInput}
                    onApplyFilters={handleApplyFiltersWithSearchClear}
                    minSearchLength={2}
                    debounceTime={300}
                    resetKey={searchResetKey}
                />
                {hasActiveFilters && (
                    <TouchableOpacity
                        style={[styles.clearFiltersButton, { backgroundColor: colors.primary + '20' }]}
                        onPress={handleResetToFitness}
                    >
                        <Text style={[styles.clearFiltersText, { color: colors.primary }]}>
                            Clear Filters
                        </Text>
                    </TouchableOpacity>
                )}
            </View>
            <View style={{ backgroundColor: colors.white, paddingHorizontal: 16, paddingVertical: 12 }}>
                {!selectedVendor && !searchQuery && (
                    <CategoryTabs
                        categories={categories}
                        selectedCategory={selectedCategory}
                        onCategorySelect={handleCategorySelect}
                    />
                )}
            </View>
            <View style={[styles.content, { backgroundColor: colors.background }]}>
                {renderContent()}
            </View>
            <NotificationModal
                visible={modalVisible}
                notification={notification}
                onClose={() => setModalVisible(false)}
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        flex: 1,
        paddingHorizontal: 16,
    },
    productList: {
        paddingVertical: 16,
        gap: 16,
    },
    productGrid: {
        paddingVertical: 16,
    },
    searchContainer: {
        paddingHorizontal: 16,
    },
    clearFiltersButton: {
        alignSelf: 'flex-start',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        marginTop: 8,
    },
    clearFiltersText: {
        fontSize: 12,
        fontFamily: 'Poppins-Medium',
    },
    loadingFooter: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 10,
    },
    loadingText: {
        marginLeft: 5,
        fontSize: 12,
        fontFamily: 'Poppins-Medium',
    },
});

export default Shop;