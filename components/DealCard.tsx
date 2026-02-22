import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { router } from 'expo-router';

interface DealCardProps {
    title: string;
    business: string;
    originalPrice: string;
    discountedPrice: string;
    expiryDays: number;
    discountPercentage: number;
    image?: string;
    id: number;
}

const DealCard = ({ title, business, originalPrice, discountedPrice, expiryDays, discountPercentage, image, id }: DealCardProps) => {
    const { theme } = useTheme();
    const colors = theme.colors;

    return (
        <View style={[styles.dealCard, { backgroundColor: colors.surface }]}>
            <View style={styles.imageContainer}>
                <Image
                    source={{ uri: image || "https://placekitten.com/200/200" }}
                    style={styles.image}
                    resizeMode="cover"
                />
                <View style={[styles.discountBadge, { backgroundColor: '#FDB03E' }]}>
                    <Text style={[styles.discountText, { color: colors.white }]}>{discountPercentage}</Text>
                </View>
            </View>

            <View style={styles.contentContainer}>
                <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
                <Text style={[styles.businessName, { color: colors.textSecondary }]}>{business}</Text>

                <View style={styles.priceRow}>
                    <View>
                        <Text style={[styles.discountedPrice, { color: colors.primary }]}>
                            ₦{Math.round(Number(discountedPrice)).toLocaleString('en-NG')}
                        </Text>
                        <Text style={[styles.originalPrice, { color: colors.textSecondary }]}>
                            ₦{Math.round(Number(originalPrice)).toLocaleString('en-NG')}
                        </Text>
                    </View>



                    <TouchableOpacity onPress={() => router.push(`/product-details?planId=${id}`)} style={[styles.viewDealButton, { backgroundColor: colors.primary }]}>
                        <Text style={[styles.viewDealText, { color: colors.white }]}>View Deal</Text>
                    </TouchableOpacity>
                </View>


            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    dealCard: {
        borderRadius: 8,
        overflow: 'hidden',
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    imageContainer: {
        position: 'relative',
        height: 150,
    },
    image: {
        width: '100%',
        height: '100%',
    },
    discountBadge: {
        position: 'absolute',
        right: 0,
        top: 0,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderBottomLeftRadius: 8,
    },
    discountText: {
        fontWeight: 'bold',
        fontSize: 12,
    },
    contentContainer: {
        padding: 16,
    },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    businessName: {
        fontSize: 14,
        marginBottom: 12,
    },
    priceRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 5,
    },
    discountedPrice: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 10
    },
    originalPrice: {
        fontSize: 14,
        textDecorationLine: 'line-through',
    },
    expiryBadge: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        marginBottom: 10,
        borderRadius: 16,
    },
    expiryText: {
        fontSize: 12,
    },
    viewDealButton: {
        paddingVertical: 10,
        borderRadius: 4,
        alignItems: 'center',
        justifyContent: 'center',
    },
    viewDealText: {
        fontWeight: 'bold',
        fontSize: 14,
        paddingHorizontal: 10
    },
});

export default DealCard;