import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCartOperations } from '@/context/CartContext';
import { useTheme } from '@/context/ThemeContext';
import { ShopProduct } from '@/store/shopStore';
import { router } from 'expo-router';
import ProductCard from './ProductCard';
import BottomLoader from './BottomLoader';

export type Product = {
    id: string;
    name: string;
    price: number;
    image: any;
    description?: string;
};

type VendorProductsProps = {
    vendor: {
        name: string;
        id: number;
        category: string;
    };
    products: ShopProduct[];
    onBackPress: () => void;
    searchQuery?: string;
    onLoadMore?: () => void;
    hasMorePages?: boolean;
    isLoadingMore?: boolean;
    onRefresh?: () => void;
    refreshing?: boolean;
    isLoading?: boolean;
};

const VendorProducts: React.FC<VendorProductsProps> = ({
    vendor,
    products,
    onBackPress,
    searchQuery = '',
    onLoadMore,
    hasMorePages = false,
    isLoadingMore = false,
    onRefresh,
    refreshing = false,
    isLoading = false
}) => {
    const { theme } = useTheme();
    const colors = theme.colors;

    const filteredProducts = React.useMemo(() => {
        // #region agent log
        fetch('http://127.0.0.1:7243/ingest/0afde9e4-57a6-49ae-9c19-985b7839f0c8', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ location: 'components/VendorProducts.tsx:filteredProducts', message: 'filteredProducts computing', data: { productsCount: products?.length, productsSample: products?.slice(0, 2), searchQuery }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'undefined_error' }) }).catch(() => { });
        // #endregion

        if (!searchQuery) return products;
        const query = String(searchQuery || '').toLowerCase();
        return products.filter(product => {
            const name = String((product as any).productName ?? (product as any).name ?? '').toLowerCase();
            const vendor = String((product as any).vendor ?? (product as any).vendorName ?? '').toLowerCase();
            return name.includes(query) || vendor.includes(query);
        });
    }, [products, searchQuery]);

    return (
        <View style={styles.container}>
            <TouchableOpacity
                style={[styles.backButton, { backgroundColor: colors.primary + '10' }]}
                onPress={onBackPress}
            >
                <Ionicons name="arrow-back" size={18} color={colors.primary} />
                <Text style={[styles.backButtonText, { color: colors.primary }]}>Back to vendors</Text>
            </TouchableOpacity>

            <Text style={[styles.vendorName, { color: colors.text }]}>{vendor.name}</Text>
            {/* <Text style={[styles.vendorName, { color: colors.text, fontSize: 14 }]}>{vendor.category}</Text> */}

            <FlatList
                data={filteredProducts}
                keyExtractor={(item) => {
                    // #region agent log
                    fetch('http://127.0.0.1:7243/ingest/0afde9e4-57a6-49ae-9c19-985b7839f0c8', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ location: 'components/VendorProducts.tsx:keyExtractor', message: 'keyExtractor called', data: { item, itemType: typeof item, itemKeys: item ? Object.keys(item) : null, productID: item?.productID, id: (item as any)?.id }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'undefined_error' }) }).catch(() => { });
                    // #endregion
                    return (item?.productID || (item as any)?.id || 'fallback').toString();
                }}
                renderItem={({ item }) => {
                    // #region agent log
                    fetch('http://127.0.0.1:7243/ingest/0afde9e4-57a6-49ae-9c19-985b7839f0c8', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ location: 'components/VendorProducts.tsx:renderItem', message: 'renderItem called', data: { item, itemType: typeof item, itemKeys: item ? Object.keys(item) : null, productID: item?.productID, id: (item as any)?.id }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'undefined_error' }) }).catch(() => { });
                    // #endregion
                    return (
                        <ProductCard
                            product={{
                                id: item?.productID || (item as any)?.id,
                                productName: (item as any).productName ?? (item as any).name,
                                price: Number((item as any).discountedPrice ?? (item as any).price ?? (item as any).retailPrice) || 0,
                                image: (item as any).images?.[0] ?? (item as any).imageURL
                            }}
                            onPress={() => {
                                router.push(`/product-details?planId=${item?.productID || (item as any)?.id}`);
                            }}
                        />
                    );
                }}
                numColumns={2}
                columnWrapperStyle={{ gap: 0 }}
                contentContainerStyle={styles.productGrid}
                showsVerticalScrollIndicator={false}
                onEndReached={() => {
                    if (hasMorePages && !isLoadingMore && onLoadMore) {
                        onLoadMore();
                    }
                }}
                onEndReachedThreshold={0.5}
                refreshing={refreshing}
                onRefresh={onRefresh}
                ListFooterComponent={() => {
                    // Don't show "You've reached the end" if we're in initial loading state with no products
                    const isInitialLoading = isLoading && filteredProducts.length === 0;

                    // If we're initially loading and have no products, show loading indicator or nothing
                    if (isInitialLoading) {
                        return (
                            <View style={styles.loadingFooter}>
                                <BottomLoader />
                            </View>
                        );
                    }

                    // If we have no products and not loading, don't show footer (empty state will be handled by FlatList)
                    if (filteredProducts.length === 0 && !isLoading) {
                        return null;
                    }

                    // Normal footer logic when we have products
                    return (
                        <View style={styles.loadingFooter}>
                            {isLoadingMore && hasMorePages ? (
                                <BottomLoader />
                            ) : hasMorePages ? (
                                <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Scroll to load more</Text>
                            ) : (
                                <Text style={[styles.loadingText, { color: colors.textSecondary }]}>You've reached the end</Text>
                            )}
                        </View>
                    );
                }}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: 12,
    },
    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        borderRadius: 8,
        alignSelf: 'flex-start',
        marginBottom: 16,
    },
    backButtonText: {
        marginLeft: 6,
        fontFamily: 'Poppins-Medium',
    },
    vendorName: {
        fontSize: 22,
        fontFamily: 'Poppins-Bold',
        marginBottom: 5,
    },
    productGrid: {
        paddingVertical: 12,
        paddingHorizontal: 0,


    },
    productCard: {
        flexDirection: 'row',
        marginBottom: 16,
        borderRadius: 12,
        padding: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    productImage: {
        width: 80,
        height: 80,
        borderRadius: 8,
        backgroundColor: '#f0f0f0',
    },
    productDetails: {
        flex: 1,
        marginLeft: 16,
        justifyContent: 'space-between',
    },
    productName: {
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold',
        marginBottom: 8,
    },
    priceContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    productPrice: {
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
    },
    addButton: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
    },
    addButtonText: {
        fontSize: 14,
        fontFamily: 'Poppins-Medium',
    },
    loadingFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 20,
    },
    loadingText: {
        marginLeft: 10,
        fontSize: 14,
        fontFamily: 'Poppins-Medium',
    }
});

export default VendorProducts;