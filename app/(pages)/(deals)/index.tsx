// App.js
import React, { useEffect, useState, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, StatusBar, SafeAreaView, TextInput, ActivityIndicator, Animated } from 'react-native';
import DealCard from '@/components/DealCard';
import CheckupCard from '@/components/CheckupCard';
import SectionHeader from '@/components/SectionHeader';
import CategoryFilter from '@/components/CategoryFilter';
import { Feather } from '@expo/vector-icons';
// import { TextInput } from 'react-native';
import Header from '@/components/ui/header';
import { useTheme } from '@/context/ThemeContext';
import { useDealsStore } from '@/store/dealsStore';
import { useDeals } from '@/hooks/useDeals';
import { useTopDeals } from '@/hooks/useTopDeals';
import { useFeaturedDeals } from '@/hooks/useFeaturedDeals';
import { useLogger } from '@/context/LogtailProvider';
import EmptyState from '@/app/components/EmptyState';
import DealSkeleton from '@/components/DealSkeleton';
import { Skeleton } from 'moti/skeleton';

export default function App() {
    const { theme, isDark } = useTheme();
    const colors = theme.colors;
    const { deals, isLoading, error } = useDealsStore();
    const { refetch } = useDeals();
    const { log } = useLogger();

    // Initialize both hooks with pagination
    const {
        deals: topDeals,
        isLoading: topDealsLoading,
        error: topDealsError,
        pagination: topDealsPagination,
        fetchNextPage: fetchMoreTopDeals
    } = useTopDeals({
        pageSize: 8,
        minDiscountPercentage: 20
    });


    const {
        deals: featuredDealsList = [],
        isLoading: featuredDealsLoading,
        error: featuredDealsError,
        pagination: featuredDealsPagination,
        fetchNextPage: fetchMoreFeaturedDeals
    } = useFeaturedDeals({
        pageSize: 8,
        includeExpiring: true
    });

    // State to keep track of the selected category
    const [selectedCategory, setSelectedCategory] = useState('all');

    // Fade transition for skeletons and content
    const featuredSkeletonOpacity = useRef(new Animated.Value(1)).current;
    const featuredContentOpacity = useRef(new Animated.Value(0)).current;
    const allSkeletonOpacity = useRef(new Animated.Value(1)).current;
    const allContentOpacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (!(topDealsLoading || featuredDealsLoading)) {
            Animated.parallel([
                Animated.timing(featuredSkeletonOpacity, {
                    toValue: 0,
                    duration: 350,
                    useNativeDriver: true,
                }),
                Animated.timing(featuredContentOpacity, {
                    toValue: 1,
                    duration: 350,
                    useNativeDriver: true,
                }),
                Animated.timing(allSkeletonOpacity, {
                    toValue: 0,
                    duration: 350,
                    useNativeDriver: true,
                }),
                Animated.timing(allContentOpacity, {
                    toValue: 1,
                    duration: 350,
                    useNativeDriver: true,
                }),
            ]).start();
        } else {
            featuredSkeletonOpacity.setValue(1);
            featuredContentOpacity.setValue(0);
            allSkeletonOpacity.setValue(1);
            allContentOpacity.setValue(0);
        }
    }, [topDealsLoading, featuredDealsLoading]);

    // Sample data for deals
    // const featuredDeals = [
    //     {
    //         id: 1,
    //         title: "50% Off Annual Gym Membership",
    //         business: "Fitness Factory",
    //         originalPrice: "5,599.99",
    //         discountedPrice: "3,299.99",
    //         expiryDays: 3,
    //         discountPercentage: 50,
    //         category: "fitness"
    //     },
    //     {
    //         id: 2,
    //         title: "50% Off Annual Gym Membership",
    //         business: "Fitness Factory",
    //         originalPrice: "5,599.99",
    //         discountedPrice: "3,299.99",
    //         expiryDays: 3,
    //         discountPercentage: 50,
    //         category: "fitness"
    //     },
    //     {
    //         id: 3,
    //         title: "50% Off Annual Gym Membership",
    //         business: "Fitness Factory",
    //         originalPrice: "5,599.99",
    //         discountedPrice: "3,299.99",
    //         expiryDays: 3,
    //         discountPercentage: 50,
    //         category: "fitness"
    //     }
    // ];

    const healthCheckups = [
        {
            id: 1,
            title: "30% Off Complete Health Checkup",
            business: "Fitness Factory",
            originalPrice: "299.99",
            discountedPrice: "209.99",
            daysLeft: 7,
            discountPercentage: 30,
            category: "diagnostics"
        },
        {
            id: 2,
            title: "30% Off Complete Health Checkup",
            business: "Fitness Factory",
            originalPrice: "299.99",
            discountedPrice: "209.99",
            daysLeft: 7,
            discountPercentage: 30,
            category: "diagnostics"
        },
        {
            id: 3,
            title: "30% Off Complete Health Checkup",
            business: "Fitness Factory",
            originalPrice: "299.99",
            discountedPrice: "209.99",
            daysLeft: 7,
            discountPercentage: 30,
            category: "diagnostics"
        }
    ];

    // Filter deals based on selected category
    const filteredFeaturedDeals = selectedCategory === 'all'
        ? topDeals as any
        : topDeals.filter((deal: any) => deal.categoryName.toLowerCase() === selectedCategory.toLowerCase());

    const filteredHealthCheckups = selectedCategory === 'all'
        ? featuredDealsList as any
        : featuredDealsList.filter((checkup: any) => checkup.categoryName.toLowerCase() === selectedCategory.toLowerCase());
    // Handler for category change
    const handleCategoryChange = (categoryId: string) => {
        setSelectedCategory(categoryId);
    };

    // Log states whenever they change
    useEffect(() => {
        log('Top Deals State', 'info', {
            dealsCount: topDeals.length,
            isLoading: topDealsLoading,
            error: topDealsError,
            pagination: topDealsPagination
        });
    }, [topDeals, topDealsLoading, topDealsError, topDealsPagination]);

    useEffect(() => {
        log('Featured Deals State', 'info', {
            dealsCount: featuredDealsList.length,
            isLoading: featuredDealsLoading,
            error: featuredDealsError,
            pagination: featuredDealsPagination
        });
    }, [featuredDealsList, featuredDealsLoading, featuredDealsError, featuredDealsPagination]);

    // Log when next page is fetched
    const handleLoadMoreTopDeals = () => {
        log('Fetching more top deals', 'info', {
            currentPage: topDealsPagination.currentPage,
            totalPages: topDealsPagination.totalPages
        });
        fetchMoreTopDeals();
    };

    const handleLoadMoreFeaturedDeals = () => {
        log('Fetching more featured deals', 'info', {
            currentPage: featuredDealsPagination.currentPage,
            totalPages: featuredDealsPagination.totalPages
        });
        fetchMoreFeaturedDeals();
    };

    // Calculate dynamic heights based on content availability
    const hasFeaturedDeals = filteredFeaturedDeals.length > 0;
    const hasAllDeals = filteredHealthCheckups.length > 0;
    const isAnyLoading = topDealsLoading || featuredDealsLoading;

    // Calculate heights dynamically
    const getFeaturedDealsHeight = () => {
        if (isAnyLoading) return '75%';
        if (!hasFeaturedDeals && !hasAllDeals) return '50%'; // Show empty state
        if (!hasFeaturedDeals && hasAllDeals) return '0%'; // Hide featured section
        if (hasFeaturedDeals && !hasAllDeals) return '100%'; // Featured takes full space
        return '70%'; // Default split
    };

    const getAllDealsHeight = () => {
        if (isAnyLoading) return '25%';
        if (!hasFeaturedDeals && !hasAllDeals) return '30%'; // Show empty state
        if (!hasFeaturedDeals && hasAllDeals) return '100%'; // All deals takes full space
        if (hasFeaturedDeals && !hasAllDeals) return '0%'; // Hide featured deals section
        return '30%'; // Default split
    };

    console.log('🔍 filteredFeaturedDeals:', filteredFeaturedDeals);
    // Show loading state if any deals are loading
    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.white }]}>
            <Header title='Deals & Offers' />
            <View style={{ backgroundColor: colors.background }}>
                <View style={[styles.searchBar, { backgroundColor: colors.surface }]}>
                    <Feather name="search" size={20} color={colors.textSecondary} />
                    <TextInput
                        style={[styles.searchInput, { color: colors.text }]}
                        placeholder="Search..."
                        placeholderTextColor={colors.textSecondary}
                    />
                </View>
                <View>
                    <CategoryFilter onCategoryChange={handleCategoryChange} />
                </View>
            </View>

            {/* Featured Deals Section */}
            {(!hasFeaturedDeals && !hasAllDeals && !isAnyLoading) ? null : (
                <>
                    <SectionHeader title="Featured Deals" />
                    <ScrollView style={[styles.scrollView, { backgroundColor: colors.background, height: getFeaturedDealsHeight() }]}>
                        <Animated.View style={{ opacity: featuredSkeletonOpacity, position: 'absolute', width: '100%' }} pointerEvents={isAnyLoading ? 'auto' : 'none'}>
                            <View style={[styles.dealsContainer, { marginTop: 10, marginBottom: 50 }]}>
                                {[...Array(3)].map((_, i) => (
                                    <DealSkeleton key={`featured-skeleton-${i}`} />
                                ))}
                            </View>
                        </Animated.View>
                        <Animated.View style={{ opacity: featuredContentOpacity }} pointerEvents={isAnyLoading ? 'none' : 'auto'}>
                            {hasFeaturedDeals ? (
                                <View style={[styles.dealsContainer, { marginTop: 10, marginBottom: 50 }]}>
                                    {filteredFeaturedDeals.map((deal: any) => (
                                        <DealCard
                                            key={deal?.planId || ''}
                                            title={deal?.name || ''}
                                            business={deal?.vendorName || ''}
                                            originalPrice={deal?.originalPrice?.toString() || '0'}
                                            discountedPrice={deal?.price?.toString() || '0'}
                                            expiryDays={deal?.expiryDays || 0}
                                            discountPercentage={deal?.percentageOff || 0}
                                            image={deal?.imageUrl || ''}
                                            id={deal?.planId || ''}
                                        />
                                    ))}
                                </View>
                            ) : null}
                        </Animated.View>
                    </ScrollView>
                </>
            )}

            {/* All Deals Section */}
            {(!hasFeaturedDeals && !hasAllDeals && !isAnyLoading) ? (
                <View style={[styles.noDealsContainer, { backgroundColor: colors.background }]}>
                    <EmptyState title="No Deals Available" />
                </View>
            ) : (
                <>
                    <SectionHeader title="All Deals" />
                    <ScrollView style={[styles.scrollView, { backgroundColor: colors.background, height: getAllDealsHeight() }]}>
                        <Animated.View style={{ opacity: allSkeletonOpacity, position: 'absolute', width: '100%' }} pointerEvents={isAnyLoading ? 'auto' : 'none'}>
                            <View style={styles.dealsContainer}>
                                {[...Array(3)].map((_, i) => (
                                    <DealSkeleton key={`all-skeleton-${i}`} />
                                ))}
                            </View>
                        </Animated.View>
                        <Animated.View style={{ opacity: allContentOpacity }} pointerEvents={isAnyLoading ? 'none' : 'auto'}>
                            {hasAllDeals ? (
                                <View style={styles.dealsContainer}>
                                    {filteredHealthCheckups.map((checkup: any) => (
                                        <CheckupCard
                                            key={checkup.id}
                                            title={checkup?.name || ''}
                                            business={checkup?.business?.name || ''}
                                            originalPrice={checkup.originalPrice?.toString() || '0'}
                                            discountedPrice={checkup.discountedPrice?.toString() || '0'}
                                            daysLeft={checkup.expiryDays || 0}
                                            discountPercentage={checkup.percentageOff || 0}
                                            image={checkup?.images?.[0] || ''}
                                            id={checkup.id}
                                        />
                                    ))}
                                </View>
                            ) : null}
                        </Animated.View>
                    </ScrollView>
                </>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        marginHorizontal: 16,
        marginTop: 16,
        borderRadius: 12,
        // Add shadow for iOS
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.10,
        shadowRadius: 4,
        // Add elevation for Android
        elevation: 3,
    },
    searchInput: {
        flex: 1,
        marginLeft: 8,
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
    },
    scrollView: {
        // flex: 1,
        paddingHorizontal: 16,
    },
    dealsContainer: {
        marginTop: 5,
    },
    noDealsContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 32,
    },
    noDealsText: {
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
    },
});