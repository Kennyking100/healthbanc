import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Image,
    TouchableOpacity,
    FlatList,
    SafeAreaView,
    ActivityIndicator,
    RefreshControl
} from 'react-native';
import { Feather, FontAwesome, Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/context/ThemeContext';
import { router } from 'expo-router';
import Header from '@/components/ui/header';
import { useScreenTracking } from '@/hooks/useScreenTracking';
import { useRecommendations } from '@/hooks/useRecommendations';
import type { Plan } from '@/store/recommendationStore';
import SearchBar from '@/components/SearchBar';
import { filterPlans } from '@/utils/filterUtils';

const categoryFilters = [
    { icon: require('@/assets/icons/frame-1.svg'), label: 'Diagnostics' },
    { icon: require('@/assets/icons/frame-2.svg'), label: 'Fitness' },
    { icon: require('@/assets/icons/frame-4.svg'), label: 'Healthy Meals' },
];

export default function Homepage() {
    const { theme } = useTheme();
    const { colors } = theme;
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeFilters, setActiveFilters] = useState<any>(null);
    const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const {
        plans,
        isLoading,
        error,
        pagination,
        refresh,
        fetchNextPage,
        handlePriceRange
    } = useRecommendations({
        category: selectedCategory || undefined,
        onlyDiscounted: true,
        sortByPrice: 'asc',
        pageSize: 10,
        searchText: searchQuery
    });

    // Add state for maintaining all loaded plans
    const [allLoadedPlans, setAllLoadedPlans] = useState<Plan[]>([]);

    // Handle filter application
    const handleApplyFilters = useCallback((filters: any) => {
        if (filters.priceRange) {
            const min = parseFloat(filters.priceRange.min) || 0;
            const max = parseFloat(filters.priceRange.max) || Infinity;
            handlePriceRange(min, max);
        }
        setActiveFilters(filters);
    }, [handlePriceRange]);

    // Update allLoadedPlans when new plans are fetched
    useEffect(() => {
        if (plans.length > 0) {
            setAllLoadedPlans(prev => {
                // Use a Map to handle duplicates efficiently
                const planMap = new Map();

                // First add all previous plans
                prev.forEach(plan => planMap.set(plan.id, plan));

                // Then add new plans (will update if same ID exists)
                plans.forEach(plan => planMap.set(plan.id, plan));

                // Convert back to array and maintain order
                return Array.from(planMap.values());
            });
        } else if (pagination.currentPage === 1) {
            // Reset the list if we're on the first page and there are no plans
            setAllLoadedPlans([]);
        }
    }, [plans, pagination.currentPage]);

    // Clear plans when search or filters change
    useEffect(() => {
        setAllLoadedPlans([]);
    }, [searchQuery, selectedCategory]);

    const handleSearch = useCallback((query: string) => {
        // Clear any pending debounce
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }

        // If empty string, update immediately
        if (!query.trim()) {
            setSearchQuery('');
            return;
        }

        // Debounce the search state update
        searchTimeoutRef.current = setTimeout(() => {
            setSearchQuery(query.trim());
        }, 500); // 500ms debounce
    }, []);

    const handleRefresh = useCallback(async () => {
        setIsRefreshing(true);
        await refresh(1);
        setIsRefreshing(false);
    }, [refresh]);

    const handleLoadMore = useCallback(() => {
        if (!isLoading && pagination.currentPage < pagination.totalPages) {
            console.log('Loading more items:', {
                currentPage: pagination.currentPage,
                totalPages: pagination.totalPages
            });
            fetchNextPage();
        }
    }, [isLoading, pagination, fetchNextPage]);

    const handleCategorySelect = useCallback((category: string) => {
        setSelectedCategory(prev => prev === category ? null : category);
    }, []);

    // Cleanup timeout on unmount
    useEffect(() => {
        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
            }
        };
    }, []);

    const renderItem = useCallback(({ item: plan }: { item: Plan }) => (
        <TouchableOpacity
            onPress={() => {
                router.push(`/(pages)/product-details?planId=${plan.id}`);
            }}
        >
            <View style={[styles.card, { backgroundColor: colors.white }]}>
                <Image
                    source={{ uri: plan.imageURL }}
                    style={styles.cardImage}
                />
                <View style={[styles.cardBadge, { backgroundColor: colors.primary }]}>
                    <Text style={[styles.cardBadgeText, { color: colors.white }]}>{plan.vendorName}</Text>
                </View>
                <TouchableOpacity style={styles.heartIcon}>
                    <Feather name="heart" size={20} color="#34A853" />
                </TouchableOpacity>
                <View style={[styles.cardContent, { backgroundColor: colors.white }]}>
                    <Text numberOfLines={1} style={[styles.cardTitle, { color: colors.text }]}>{plan.name}</Text>
                    <View style={styles.ratingRow}>
                        <Text style={[styles.rating, { color: colors.text }]}>4.5</Text>
                        <Text style={[styles.ratingIcon, { color: colors.primary }]}>★</Text>
                        <Text style={[styles.ratingText, { color: colors.textSecondary }]}>| Ratings</Text>
                        <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                    </View>
                </View>
                <View style={styles.priceRow}>
                    <Text style={[styles.currentPrice, { color: colors.text }]}>
                        {new Intl.NumberFormat('en-NG', {
                            style: 'currency',
                            currency: 'NGN'
                        }).format(plan.price)}
                    </Text>
                    {plan.originalPrice > plan.price && (
                        <>
                            <Text style={[styles.originalPrice, { color: colors.textSecondary }]}>
                                {new Intl.NumberFormat('en-NG', {
                                    style: 'currency',
                                    currency: 'NGN'
                                }).format(plan.originalPrice)}
                            </Text>
                            <View style={[styles.discountBadge, { backgroundColor: colors.error }]}>
                                <Text style={[styles.discountText, { color: colors.white }]}>
                                    {Math.round(((plan.originalPrice - plan.price) / plan.originalPrice) * 100)}% OFF
                                </Text>
                            </View>
                        </>
                    )}
                </View>
            </View>
        </TouchableOpacity>
    ), [colors]);

    const ListEmptyComponent = useCallback(() => (
        <View style={[styles.emptyContainer, { backgroundColor: colors.background }]}>
            {isLoading ? (
                <ActivityIndicator size="large" color={colors.primary} />
            ) : error ? (
                <View style={styles.errorContainer}>
                    <Text style={[styles.errorText, { color: colors.text }]}>{error}</Text>
                    <TouchableOpacity onPress={() => refresh(1)}>
                        <Text style={[styles.retryText, { color: colors.primary }]}>Tap to retry</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <View style={styles.emptyContainer}>
                    <Text style={[styles.emptyText, { color: colors.text }]}>No plans found</Text>
                    {(searchQuery || selectedCategory) && (
                        <Text style={[styles.hintText, { color: colors.textSecondary }]}>Try adjusting your filters</Text>
                    )}
                </View>
            )}
        </View>
    ), [isLoading, error, colors, searchQuery, selectedCategory, refresh]);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <Header title="Curated" />
            <ScrollView
                style={[styles.scrollView, { backgroundColor: colors.background }]}
                refreshControl={
                    <RefreshControl
                        refreshing={isRefreshing}
                        onRefresh={handleRefresh}
                        colors={[colors.primary]}
                        tintColor={colors.primary}
                    />
                }
            >
                {/* Search Bar */}
                <SearchBar
                    onSearch={handleSearch}
                    onApplyFilters={handleApplyFilters}
                />

                {/* Category Filters */}
                <View style={styles.categorySection}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Categories</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
                        {categoryFilters.map((category) => (
                            <TouchableOpacity
                                key={category.label}
                                style={[
                                    styles.categoryButton,
                                    selectedCategory === category.label && { backgroundColor: colors.primary }
                                ]}
                                onPress={() => handleCategorySelect(category.label)}
                            >
                                <Text style={[
                                    styles.categoryText,
                                    { color: selectedCategory === category.label ? colors.white : colors.text }
                                ]}>
                                    {category.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>

                {/* Plans List */}
                <View style={styles.plansSection}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                        {selectedCategory ? `${selectedCategory} Plans` : 'All Plans'}
                    </Text>
                    <FlatList
                        data={allLoadedPlans}
                        renderItem={renderItem}
                        keyExtractor={(item) => item.id.toString()}
                        numColumns={2}
                        columnWrapperStyle={styles.row}
                        contentContainerStyle={styles.listContainer}
                        onEndReached={handleLoadMore}
                        onEndReachedThreshold={0.1}
                        ListEmptyComponent={ListEmptyComponent}
                        scrollEnabled={false}
                    />
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        // backgroundColor: '#FFFFFF', // replaced by theme
    },
    scrollView: {
        flex: 1,
        // backgroundColor: '#FFFFFF', // replaced by theme
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        alignItems: 'center',
    },
    headerTitle: { fontSize: 16, fontWeight: '600' },
    searchBar: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderRadius: 30,
        paddingHorizontal: 16,
        paddingVertical: 14,
        marginHorizontal: 24,
        borderWidth: 1,
        borderColor: '#eee',
        alignItems: 'center',
        marginTop: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
        elevation: 4,
    },
    searchInput: { flex: 1, marginLeft: 8 },
    categories: { marginVertical: 16, paddingHorizontal: 24 },
    categoryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#0F4BFF',
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 6,
        marginRight: 12,
    },
    categoryIcon: { width: 24, height: 24, marginRight: 6 },
    categoryText: { fontWeight: '600', fontSize: 12, color: '#007AFF' },
    sectionHeader: { alignItems: 'center', marginBottom: 16 },
    subtitle: { fontSize: 14, color: '#888', marginBottom: 10, fontFamily: 'Poppins', fontWeight: '300' },
    title: { fontSize: 28, fontWeight: '700', fontFamily: 'Poppins' },
    resultCount: {
        fontSize: 12,
        color: '#666',
        marginTop: 8
    },
    card: {
        width: 280,
        height: 428,
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        marginRight: 16,
        shadowOffset: { width: 10, height: -120 },
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 30,
        elevation: 3,
        marginTop: 20
    },
    cardImage: {
        width: 250,
        height: 220,
        borderRadius: 25,
        marginBottom: 12,
    },
    cardContent: {
        marginBottom: 12
    },
    cardBadge: {
        position: 'absolute',
        bottom: 200,
        left: 24,
        backgroundColor: '#fff',
        borderRadius: 20,
        paddingHorizontal: 15,
        paddingVertical: 15,
        borderWidth: 1,
        borderColor: '#eee',
    },
    cardBadgeText: { fontSize: 12, color: '#34A853' },
    heartIcon: { position: 'absolute', top: 16, right: 30, backgroundColor: '#fff', padding: 5, borderRadius: 15 },
    cardTitle: { fontSize: 16, fontWeight: '500', marginVertical: 10, fontFamily: 'Poppins', letterSpacing: 0.5 },
    ratingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
        marginBottom: 20,
    },
    rating: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
    },
    ratingIcon: {
        fontSize: 14,
        color: '#FFB800',
        marginLeft: 4,
    },
    ratingText: {
        fontSize: 14,
        color: '#666',
        marginLeft: 4,
    },
    priceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 8,
        alignContent: 'space-between',
        gap: 20,
        alignSelf: 'center',
    },
    currentPrice: { fontSize: 16, fontWeight: '700' },
    originalPrice: {
        fontSize: 12,
        textDecorationLine: 'line-through',
        color: '#888',
        marginLeft: 8,
    },
    discountBadge: {
        backgroundColor: '#FBBC04',
        paddingHorizontal: 8,
        paddingVertical: 8,
        borderRadius: 20,
    },
    discountText: { fontSize: 10, fontWeight: '700' },
    bottomBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: 16,
        alignItems: 'center',
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderColor: '#eee',
    },
    buyNow: {
        flex: 1,
        backgroundColor: '#0F4BFF',
        paddingVertical: 22,
        borderRadius: 30,
        alignItems: 'center',
        marginRight: 16,
    },
    buyNowText: { color: '#fff', fontWeight: '600' },
    cartButton: {
        width: 50,
        height: 50,
        borderRadius: 12,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#eee',
    },
    scrollViewContent: {
        paddingBottom: 80,
    },
    loadingContainer: {
        height: 428,
        justifyContent: 'center',
        alignItems: 'center'
    },
    errorContainer: {
        height: 428,
        justifyContent: 'center',
        alignItems: 'center'
    },
    errorText: {
        color: '#ff0000',
        marginBottom: 8
    },
    emptyContainer: {
        width: 280,
        height: 428,
        justifyContent: 'center',
        alignItems: 'center'
    },
    categorySection: {
        marginTop: 20,
        paddingHorizontal: 24,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 10,
        fontFamily: 'Poppins',
    },
    categoryScroll: {
        paddingVertical: 8,
    },
    row: {
        justifyContent: 'space-between',
        marginBottom: 16,
    },
    listContainer: {
        paddingHorizontal: 24,
        paddingBottom: 80,
    },
    retryText: {
        fontSize: 14,
        marginTop: 8,
    },
    emptyText: {
        fontSize: 16,
        textAlign: 'center',
        marginBottom: 10,
    },
    hintText: {
        fontSize: 12,
        textAlign: 'center',
    },
    plansSection: {
        marginTop: 20,
    },
});


