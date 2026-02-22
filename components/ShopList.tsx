import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import ShopItem from './ShopItem';

type Vendor = {
    id: number;
    name: string;
    category: string;
    productCount: number;
};

interface ShopListProps {
    shops: Vendor[];
    onVendorSelect: (vendor: Vendor) => void;
}

const ShopList: React.FC<ShopListProps> = ({ shops, onVendorSelect }) => {
    return (
        <FlatList
            data={shops}
            keyExtractor={(item) => item.id.toString()}
            renderItem={({ item }) => (
                <ShopItem
                    shop={item}
                    onPress={() => onVendorSelect(item)}
                />
            )}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
        />
    );
};

const styles = StyleSheet.create({
    listContainer: {
        paddingTop: 8,
        paddingBottom: 20,
    },
});

export default ShopList;