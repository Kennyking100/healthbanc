import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/context/ThemeContext';
import { useDeals } from '@/hooks/useDeals';
import { useDealsStore } from '@/store/dealsStore';
import { formatCurrency } from '@/utils/format';
import Header from '@/components/ui/header';

const DealCard = ({ deal }) => {
    const { theme } = useTheme();
    const colors = theme.colors;

    const calculateDiscountedPrice = (price: number, discount: number) => {
        return price - (price * (discount / 100));
    };

    return (
        <TouchableOpacity
            style={[styles.dealCard, { backgroundColor: colors.surface }]}
            onPress={() => {
                // Handle deal selection
            }}
        >
            <Image
                source={{ uri: deal.imageURL }}
                style={styles.dealImage}
                resizeMode="cover"
            />
            {deal.tag && (
                <View style={[styles.tagContainer, { backgroundColor: colors.primary }]}>
                    <Text style={[styles.tagText, { color: colors.surface }]}>{deal.tag}</Text>
                </View>
            )}
            <View style={styles.dealInfo}>
                <Text style={[styles.dealName, { color: colors.text }]} numberOfLines={1}>
                    {deal.name}
                </Text>
                <Text style={[styles.vendorName, { color: colors.textSecondary }]} numberOfLines={1}>
                    {deal.vendorName}
                </Text>
                <View style={styles.priceContainer}>
                    <Text style={[styles.price, { color: colors.primary }]}>
                        {formatCurrency(calculateDiscountedPrice(deal.price, deal.discount))}
                    </Text>
                    {deal.discount > 0 && (
                        <Text style={[styles.originalPrice, { color: colors.textSecondary }]}>
                            {formatCurrency(deal.price)}
                        </Text>
                    )}
                </View>
                {deal.discount > 0 && (
                    <View style={[styles.discountBadge, { backgroundColor: `${colors.primary}15` }]}>
                        <Text style={[styles.discountText, { color: colors.primary }]}>
                            {deal.discount}% OFF
                        </Text>
                    </View>
                )}
            </View>
        </TouchableOpacity>
    );
};

export default function DealsScreen() {
    const { theme } = useTheme();
    const colors = theme.colors;
    const { deals, isLoading, error } = useDealsStore();
    const { refetch } = useDeals();

    useEffect(() => {
        refetch();
    }, []);

    const handleRetry = () => {
        refetch();
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.white }]}>
            <Header title="Top Deals" />
            {isLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : error ? (
                <View style={styles.errorContainer}>
                    <Text style={[styles.errorText, { color: colors.error }]}>
                        {error}
                    </Text>
                    <TouchableOpacity
                        style={[styles.retryButton, { backgroundColor: colors.primary }]}
                        onPress={handleRetry}
                    >
                        <Text style={[styles.retryText, { color: colors.surface }]}>Retry</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <ScrollView
                    style={[styles.scrollView, { backgroundColor: colors.background }]}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.contentContainer}
                >
                    {deals.map((deal) => (
                        <DealCard key={deal.id} deal={deal} />
                    ))}
                    {deals.length === 0 && (
                        <View style={styles.emptyContainer}>
                            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                                No deals available
                            </Text>
                        </View>
                    )}
                </ScrollView>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollView: {
        flex: 1,
    },
    contentContainer: {
        padding: 16,
        gap: 16,
    },
    dealCard: {
        borderRadius: 12,
        overflow: 'hidden',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    dealImage: {
        width: '100%',
        height: 200,
    },
    tagContainer: {
        position: 'absolute',
        top: 12,
        left: 12,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    tagText: {
        fontSize: 12,
        fontFamily: 'Poppins-Medium',
    },
    dealInfo: {
        padding: 12,
    },
    dealName: {
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold',
        marginBottom: 4,
    },
    vendorName: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        marginBottom: 8,
    },
    priceContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    price: {
        fontSize: 18,
        fontFamily: 'Poppins-SemiBold',
    },
    originalPrice: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        textDecorationLine: 'line-through',
    },
    discountBadge: {
        position: 'absolute',
        top: 12,
        right: 12,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    discountText: {
        fontSize: 12,
        fontFamily: 'Poppins-Medium',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 16,
    },
    errorText: {
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
        marginBottom: 16,
    },
    retryButton: {
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 8,
    },
    retryText: {
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 40,
    },
    emptyText: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
    },
}); 