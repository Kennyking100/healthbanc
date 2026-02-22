import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CategoryIcon from './CategoryIcon';
import { useTheme } from '@/context/ThemeContext';

type Vendor = {
    id: number;
    name: string;
    category: string;
    productCount: number;
};

interface ShopItemProps {
    shop: Vendor;
    onPress: () => void;
}

const ShopItem: React.FC<ShopItemProps> = ({ shop, onPress }) => {
    const { theme } = useTheme();
    const colors = theme.colors;

    const styles = StyleSheet.create({
        container: {
            flexDirection: 'row',
            alignItems: 'center',
            padding: 16,
            backgroundColor: colors.surface,
            borderRadius: 12,
            marginBottom: 8,
            marginTop: 8,
            borderWidth: 1.5,
            borderColor: colors.border,
            // shadowColor: '#000',
            // shadowOffset: { width: 0, height: 2 },
            // shadowOpacity: 0.1,
            // shadowRadius: 4,
            // elevation: 3,
        },
        iconContainer: {
            marginRight: 16,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 100,
            padding: 15,
            backgroundColor: colors.grayLightest,
        },
        infoContainer: {
            flex: 1,
        },
        shopName: {
            fontSize: 16,
            fontWeight: '600',
            color: colors.text,
            marginBottom: 4,
        },
        productCount: {
            fontSize: 14,
            color: colors.text,
        },
    });
    // Convert category name to icon name
    const getIconName = (category: string): string => {
        const categoryMap: { [key: string]: string } = {
            'Fitness': 'fitness',
            'Healthy Nutrition': 'nutrition',
            'Diagnostics': 'diagnostics',
            'Spa': 'spa',
            'Wellness & Relaxation': 'wellness',
            'Healthbanc Hub': 'like',
            'More': 'grid'
        };
        return categoryMap[category] || 'grid';
    };

    return (
        <TouchableOpacity style={[styles.container, { backgroundColor: colors.surface }]} onPress={onPress}>
            <View style={styles.iconContainer}>
                <CategoryIcon name={getIconName(shop.category)} isActive={false} />
            </View>
            <View style={styles.infoContainer}>
                <Text style={styles.shopName}>{shop.name}</Text>
                <Text style={styles.productCount}>{shop.productCount} products</Text>
            </View>

            <Ionicons name="chevron-forward" size={20} color={colors.text} />
        </TouchableOpacity>
    );
};



export default ShopItem;