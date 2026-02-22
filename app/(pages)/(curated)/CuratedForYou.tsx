import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
    View,
    Text,
    SafeAreaView,
    ActivityIndicator,
    RefreshControl,
    FlatList,
    StyleSheet,
} from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { router } from 'expo-router';
import Header from '@/components/ui/header';
import { useRecommendations } from '@/hooks/useRecommendations';
import type { Plan } from '@/store/recommendationStore';
import CuratedProductCard from '@/app/components/CuratedProductCard';
import CuratedSearchBar from '@/app/components/CuratedSearchBar';
import CategoryFilterChips from '@/app/components/CategoryFilterChips';

const categoryFilters = [
    { name: 'Diagnostics', icon: 'diagnostics' },
    { name: 'Fitness', icon: 'fitness' },
    { name: 'Healthy Meals', icon: 'nutrition' },
    { name: 'Spa', icon: 'spa' },
    { name: 'Wellness & Relaxation', icon: 'wellness' },
    { name: 'Others', icon: 'others' },
];

export default function CuratedForYou() {
    const { theme } = useTheme();
    const { colors } = theme;
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [searchInput, setSearchInput] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const numColumns = 2; // Add this constant

    const {
        plans,
        isLoading,
        error,
        pagination,
        refresh,
        fetchNextPage
    } = useRecommendations({
        category: selectedCategory || undefined,
        onlyDiscounted: true,
        sortByPrice: 'asc',
        pageSize: 10,
        searchText: searchQuery || undefined // Don't send empty strings
    });

    console.log('🔍 Plans:', plans);

    const handleSearch = useCallback((query: string) => {
        setSearchInput(query); // Always update input value
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }
        // Clear immediately if empty, otherwise debounce if 3+ chars
        if (!query.trim()) {
            setSearchQuery('');
            return;
        }
        if (query.trim().length < 2) {
            // Don't search for less than 3 characters
            return;
        }
        searchTimeoutRef.current = setTimeout(() => {
            setSearchQuery(query.trim());
        }, 500);
    }, []);

    const handleRefresh = useCallback(async () => {
        setIsRefreshing(true);
        try {
            await refresh(1);
        } finally {
            setIsRefreshing(false);
        }
    }, [refresh]);

    const handleLoadMore = useCallback(() => {
        console.log('🔄 Load more triggered:', {
            isLoading,
            currentPage: pagination.currentPage,
            totalPages: pagination.totalPages,
            totalRecords: pagination.totalRecords,
            plansLength: plans.length,
            hasMore: pagination.currentPage < pagination.totalPages
        });

        if (!isLoading && pagination.currentPage < pagination.totalPages) {
            console.log('✅ Calling fetchNextPage...');
            fetchNextPage();
        } else {
            console.log('❌ Not fetching because:', {
                isLoading,
                hasReachedEnd: pagination.currentPage >= pagination.totalPages
            });
        }
    }, [isLoading, pagination.currentPage, pagination.totalPages, fetchNextPage, plans.length, pagination.totalRecords]);

    const handleCategorySelect = useCallback((category: string) => {
        setSelectedCategory(prev => prev === category ? null : category);
    }, []);

    useEffect(() => {
        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
            }
        };
    }, []);

    const renderItem = useCallback(({ item: plan }: { item: Plan }) => (
        <View style={styles.gridItem}>
            <CuratedProductCard
                image={plan?.images[0]}
                vendor={plan.vendorName}
                title={plan.name}
                price={plan.price}
                originalPrice={plan.originalPrice}
                isFavorite={false}
                onPress={() => router.push(`/(pages)/product-details?planId=${plan.id}`)}
            />
        </View>
    ), []);

    // Remove search and categories from renderHeader
    const renderHeader = useCallback(() => (
        <View style={[styles.headerContent, { backgroundColor: colors.white }]}>
            <View style={[styles.sectionHeader, { backgroundColor: colors.white }]}>
                <Text style={[styles.subtitle, { color: colors.text }]}>Recommended Products & Services</Text>
                <Text style={[styles.title, { color: colors.text }]}>JUST FOR YOU!</Text>
            </View>
        </View>
    ), [colors.white, colors.text]);

    const renderFooter = useCallback(() => {
        if (!isLoading) return null;

        return (
            <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading more...</Text>
            </View>
        );
    }, [isLoading, colors.primary, colors.textSecondary]);

    const ListEmptyComponent = useCallback(() => (
        <View style={[styles.emptyContainer, { backgroundColor: colors.background }]}>
            {isLoading && plans.length === 0 ? (
                <>
                    <ActivityIndicator size="large" color={colors.primary} />
                    <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading plans...</Text>
                </>
            ) : error ? (
                <View style={styles.errorContainer}>
                    <Text style={[styles.errorText, { color: colors.text }]}>{error}</Text>
                    <Text style={[styles.subtitle, { color: colors.primary }]} onPress={() => refresh(1)}>
                        Tap to retry
                    </Text>
                </View>
            ) : (
                <View style={styles.errorContainer}>
                    <Text style={[styles.subtitle, { color: colors.text }]}>No plans found</Text>
                    {(searchQuery || selectedCategory) && (
                        <Text style={[styles.hintText, { color: colors.textSecondary }]}>Try adjusting your filters</Text>
                    )}
                </View>
            )}
        </View>
    ), [isLoading, error, colors, plans.length, searchQuery, selectedCategory, refresh]);

    // Debug logging
    useEffect(() => {
        console.log('📊 Plans updated:', {
            plansLength: plans.length,
            currentPage: pagination.currentPage,
            totalPages: pagination.totalPages,
            totalRecords: pagination.totalRecords,
            pageSize: pagination.pageSize,
            isLoading,
            error,
            searchQuery,
            selectedCategory
        });
    }, [plans.length, pagination, isLoading, error, searchQuery, selectedCategory]);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.white }]}>
            <Header title="Curated For You" />
            {/* Move search and categories here */}
            <CuratedSearchBar
                value={searchInput}
                onChange={handleSearch}
                placeholder="Search..."
            />
            <View style={{ marginHorizontal: 10, }}>
                <CategoryFilterChips
                    categories={categoryFilters}
                    selectedCategory={selectedCategory}
                    onSelect={handleCategorySelect}
                />
            </View>
            <FlatList
                data={plans}
                renderItem={renderItem}
                keyExtractor={(item, index) => `${item.id}-${index}`}
                numColumns={2}
                key={`flatlist-${numColumns}`}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.flatListContent}
                style={{ marginHorizontal: 10, backgroundColor: colors.white }}
                ListHeaderComponent={renderHeader}
                ListEmptyComponent={ListEmptyComponent}
                ListFooterComponent={renderFooter}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.5}
                refreshControl={
                    <RefreshControl
                        refreshing={isRefreshing}
                        onRefresh={handleRefresh}
                        colors={[colors.primary]}
                        tintColor={colors.primary}
                    />
                }
                columnWrapperStyle={{ gap: 6 }}
                initialNumToRender={10}
                maxToRenderPerBatch={10}
                windowSize={3}
                removeClippedSubviews={false}
                extraData={`${plans.length}-${isLoading}-${pagination.currentPage}`}
                onScroll={(event) => {
                    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
                    const paddingToBottom = 20;
                    const isCloseToBottom = layoutMeasurement.height + contentOffset.y >=
                        contentSize.height - paddingToBottom;

                    if (isCloseToBottom) {
                        console.log('📍 User is close to bottom, should trigger onEndReached soon');
                    }
                }}
                scrollEventThrottle={400}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        // backgroundColor: '#FFFFFF', // replaced by theme
    },
    flatListContent: {
        paddingHorizontal: 2,
        paddingBottom: 80,
    },
    headerContent: {
        paddingBottom: 16,
    },
    sectionHeader: {
        alignItems: 'center',
        marginBottom: 16,
        marginTop: 16
    },
    subtitle: {
        fontSize: 14,
        color: '#888',
        marginBottom: 10,
        fontFamily: 'Poppins',
        fontWeight: '300'
    },
    title: {
        fontSize: 28,
        fontWeight: '700',
        fontFamily: 'Poppins'
    },
    emptyContainer: {
        width: '100%',
        paddingVertical: 60,
        justifyContent: 'center',
        alignItems: 'center'
    },
    errorContainer: {
        justifyContent: 'center',
        alignItems: 'center'
    },
    errorText: {
        color: '#ff0000',
        marginBottom: 8,
        textAlign: 'center'
    },
    hintText: {
        color: '#666',
        fontSize: 12,
        marginTop: 4,
        textAlign: 'center'
    },
    gridItem: {
        flex: 1,
        marginVertical: 8,
        // marginHorizontal: 2,
        maxWidth: '50%', // Slightly less than 48% to account for margins
    },
    footerLoader: {
        paddingVertical: 20,
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 8,
        color: '#666',
        fontSize: 12,
    },
});