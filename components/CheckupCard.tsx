import { router } from 'expo-router';
import React from 'react';
import { View, Text, Image, StyleSheet, Pressable } from 'react-native';

interface CheckupCardProps {
    title: string;
    business: string;
    originalPrice: string;
    discountedPrice: string;
    daysLeft: number;
    discountPercentage: number;
    image?: string;
    id: number;
}

const CheckupCard = ({ title, business, originalPrice, discountedPrice, daysLeft, discountPercentage, image, id }: CheckupCardProps) => {
    return (
        <Pressable style={styles.checkupCard} onPress={() => router.push(`/product-details?planId=${id}`)}>
            <View style={styles.imageContainer}>
                <Image
                    source={{ uri: image || "https://placekitten.com/200/200" }}
                    style={styles.image}
                    resizeMode="cover"
                />
                <View style={styles.discountBadge}>
                    <Text style={styles.discountText}>{discountPercentage}</Text>
                </View>
            </View>

            <View style={styles.contentContainer}>
                <View style={styles.infoContainer}>
                    <Text style={styles.title}>{title}</Text>
                    <Text style={styles.businessName}>{business}</Text>
                    <View style={styles.priceContainer}>
                        <Text style={styles.discountedPrice}>₦{Math.round(Number(discountedPrice)).toLocaleString('en-NG')}</Text>
                        <Text style={styles.originalPrice}>₦{Math.round(Number(originalPrice)).toLocaleString('en-NG')}</Text>
                    </View>
                </View>

                <View style={styles.daysContainer}>
                    <Text style={styles.daysText}>{daysLeft} days</Text>
                </View>
            </View>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    checkupCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        overflow: 'hidden',
        marginBottom: 12,
        flexDirection: 'row',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    imageContainer: {
        position: 'relative',
        width: 80,
        height: 80,
    },
    image: {
        width: '100%',
        height: '100%',
    },
    discountBadge: {
        position: 'absolute',
        left: 0,
        top: 0,
        backgroundColor: '#FDB03E',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderBottomRightRadius: 4,
    },
    discountText: {
        fontWeight: 'bold',
        color: '#000000',
        fontSize: 10,
    },
    contentContainer: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 10,
    },
    infoContainer: {
        flex: 1,
    },
    title: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#000000',
        marginBottom: 2,
    },
    businessName: {
        color: '#777777',
        fontSize: 12,
        marginBottom: 4,
    },
    priceContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    discountedPrice: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#000000',
        marginRight: 6,
    },
    originalPrice: {
        fontSize: 12,
        color: '#777777',
        textDecorationLine: 'line-through',
    },
    daysContainer: {
        backgroundColor: '#FFF8E1',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 16,
        alignSelf: 'flex-start',
    },
    daysText: {
        color: '#FF8F00',
        fontSize: 12,
    },
});

export default CheckupCard;