import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import SkeletonWrapper from './SkeletonWrapper';

interface ProductCardSkeletonProps {
    style?: any;
}

const ProductCardSkeleton: React.FC<ProductCardSkeletonProps> = ({ style }) => {
    const { theme } = useTheme();
    const { colors } = theme;

    const styles = StyleSheet.create({
        container: {
            width: '47%',
            borderRadius: 12,
            overflow: 'hidden',
            backgroundColor: colors.white,
            margin: 6,
            borderWidth: 1,
            borderColor: colors.border,
        },
        imageSkeleton: {
            width: '100%',
            height: 165,
            borderRadius: 0,
        },
        content: {
            padding: 12,
            gap: 8,
        },
        nameSkeleton: {
            height: 16,
            borderRadius: 4,
        },
        priceSkeleton: {
            height: 14,
            borderRadius: 4,
            width: '60%',
        },
    });

    return (
        <View style={[styles.container, style]}>
            <SkeletonWrapper
                width="100%"
                height={165}
                radius={0}
                style={styles.imageSkeleton}
            />
            <View style={styles.content}>
                <SkeletonWrapper
                    width="100%"
                    height={16}
                    radius={4}
                    style={styles.nameSkeleton}
                />
                <SkeletonWrapper
                    width="60%"
                    height={14}
                    radius={4}
                    style={styles.priceSkeleton}
                />
            </View>
        </View>
    );
};

export default ProductCardSkeleton;
