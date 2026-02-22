import React, { useState, useEffect } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, Platform, Animated } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import SkeletonWrapper from './SkeletonWrapper';
const PLACEHOLDER = require('@/assets/images/placeholder.png');
// Try to use FastImage for caching; fall back gracefully
let FastImage: any = null;
try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    FastImage = require('react-native-fast-image');
} catch (e) {
    FastImage = null;
}

interface ProductCardProps {
    product: {
        id: number;
        productName: string;
        price: number;
        discountedPrice?: number;
        image?: any;
    };
    onPress: () => void;
}

const ProductCard = React.memo(({ product, onPress }: ProductCardProps) => {
    const { theme } = useTheme();
    const { colors } = theme;
    const [imageLoading, setImageLoading] = useState(!!product.image);
    const [imageError, setImageError] = useState(false);
    const [showSkeleton, setShowSkeleton] = useState(true);
    const fadeAnim = useState(new Animated.Value(0))[0];

    // Reset fade animation when product changes
    useEffect(() => {
        console.log('🔍 ProductCard: Product changed, resetting states for:', product.productName);
        fadeAnim.setValue(0);
        setImageLoading(!!product.image);
        setImageError(false);
        setShowSkeleton(true);
    }, [product.image, fadeAnim, product.productName]);

    // Log when loading state changes
    useEffect(() => {
        console.log('🔍 ProductCard: Loading state changed for', product.productName, '- Loading:', imageLoading, 'Error:', imageError);
    }, [imageLoading, imageError, product.productName]);

    const styles = StyleSheet.create({
        container: {
            width: '47%',
            borderRadius: 12,
            overflow: 'hidden',
            backgroundColor: '#fff',
            margin: 6,
            // Shadow for iOS
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.10,
            shadowRadius: 8,
            // Shadow for Android
            elevation: 4,
            borderWidth: 1,
            borderColor: '#F0F0F0',
        },
        imageContainer: {
            width: '100%',
            height: 165,
            position: 'relative',
            backgroundColor: colors.surface,
        },
        image: {
            width: '100%',
            height: '100%',
        },
        content: {
            padding: 12,
            flex: 1,
            justifyContent: 'space-between',
        },
        name: {
            fontSize: 14,
            fontWeight: '500',
            color: colors.textPrimary,
            lineHeight: 20,
            fontFamily: Platform.OS === 'ios' ? 'Poppins-Regular' : 'Poppins-Regular',
            marginBottom: 8,
            flex: 1,
        },
        price: {
            fontSize: 12,
            fontFamily: Platform.OS === 'ios' ? 'Poppins-SemiBold' : 'Poppins-SemiBold',
            fontWeight: '600',
            lineHeight: 20,
        },
        priceContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
        },
        originalPrice: {
            fontSize: 10,
            fontFamily: Platform.OS === 'ios' ? 'Poppins-Regular' : 'Poppins-Regular',
            fontWeight: '400',
            lineHeight: 16,
            textDecorationLine: 'line-through',
        },
    });
    return (
        <TouchableOpacity
            style={[styles.container, { backgroundColor: colors.white, shadowColor: colors.textPrimary, borderColor: colors.border }]}
            onPress={onPress}
            activeOpacity={0.9}
        >
            <View style={styles.imageContainer}>
                {(imageLoading || showSkeleton || !product.image) && (
                    <SkeletonWrapper
                        width="100%"
                        height={165}
                        radius={0}
                        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
                    />
                )}
                {product.image && !imageError ? (
                    <Animated.View style={[styles.image, { opacity: fadeAnim }]}>
                        {FastImage ? (
                            <FastImage
                                source={{ uri: product.image, priority: FastImage.priority.normal, cache: FastImage.cacheControl.immutable }}
                                style={{ width: '100%', height: '100%' }}
                                resizeMode={FastImage.resizeMode.cover}
                                onLoadStart={() => {
                                    setImageLoading(true);
                                    setShowSkeleton(true);
                                }}
                                onLoad={() => {
                                    setImageLoading(false);
                                    Animated.timing(fadeAnim, {
                                        toValue: 1,
                                        duration: 300,
                                        useNativeDriver: true,
                                    }).start();
                                    setTimeout(() => setShowSkeleton(false), 100);
                                }}
                                onError={() => {
                                    setImageLoading(false);
                                    setShowSkeleton(false);
                                    setImageError(true);
                                }}
                            />
                        ) : (
                            <Image
                                source={{ uri: product.image }}
                                style={{ width: '100%', height: '100%' }}
                                resizeMode="cover"
                                onLoadStart={() => {
                                    setImageLoading(true);
                                    setShowSkeleton(true);
                                }}
                                onLoad={() => {
                                    setImageLoading(false);
                                    Animated.timing(fadeAnim, {
                                        toValue: 1,
                                        duration: 300,
                                        useNativeDriver: true,
                                    }).start();
                                    setTimeout(() => setShowSkeleton(false), 100);
                                }}
                                onError={() => {
                                    setImageLoading(false);
                                    setShowSkeleton(false);
                                    setImageError(true);
                                }}
                            />
                        )}
                    </Animated.View>
                ) : (
                    <Image source={PLACEHOLDER} style={styles.image} resizeMode="cover" />
                )}
            </View>
            <View style={styles.content}>
                <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={2}>
                    {product.productName}
                </Text>
                <View style={styles.priceContainer}>
                    {product.discountedPrice && product.discountedPrice > 0 && product.discountedPrice < product.price ? (
                        <>
                            <Text style={[styles.price, { color: colors.primary }]}>
                                ₦{product.discountedPrice.toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                            </Text>
                            <Text style={[styles.originalPrice, { color: colors.textSecondary }]}>
                                ₦{product.price.toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                            </Text>
                        </>
                    ) : (
                        <Text style={[styles.price, { color: colors.textPrimary }]}>
                            ₦{product.price.toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                        </Text>
                    )}
                </View>
            </View>
        </TouchableOpacity>
    );
});

export default ProductCard; 