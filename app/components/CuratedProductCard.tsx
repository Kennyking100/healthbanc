import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '@/context/ThemeContext';

interface CuratedProductCardProps {
    image: string;
    vendor: string;
    title: string;
    price: number;
    originalPrice?: number;
    isFavorite?: boolean;
    onPress?: () => void;
}

const CuratedProductCard: React.FC<CuratedProductCardProps> = ({
    image,
    vendor,
    title,
    price,
    originalPrice,
    isFavorite = false,
    onPress,
}) => {
    const { theme } = useTheme();
    const colors = theme.colors;

    return (
        <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={styles.touchable}>
            <View style={[styles.card, { backgroundColor: colors.surface }]}>
                <View style={styles.imageContainer}>
                    <Image source={{ uri: image }} style={styles.cardImage} />
                    <View style={styles.badgeWrap}>
                        <View style={[styles.badge, { backgroundColor: colors.white }]}>
                            <Text style={[styles.badgeText, { color: colors.primary }]}>{vendor}</Text>
                        </View>
                    </View>
                </View>
                <Text numberOfLines={2} style={[styles.cardTitle, { color: colors.text }]}>{title}</Text>
                <View style={styles.priceRow}>
                    <Text style={[styles.currentPrice, { color: colors.text }]}>
                        ₦{Math.round(price).toLocaleString('en-NG')}
                    </Text>
                    {originalPrice && originalPrice > price && (
                        <Text style={[styles.originalPrice, { color: colors.textSecondary }]}>
                            ₦{Math.round(originalPrice).toLocaleString('en-NG')}
                        </Text>
                    )}
                </View>
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    touchable: {
        flex: 1,
        // margin: 8,
        maxWidth: '100%',
    },
    card: {
        backgroundColor: '#fff',
        minHeight: 240,
        borderTopLeftRadius: 10,
        borderTopRightRadius: 10,
        borderBottomLeftRadius: 10,
        borderBottomRightRadius: 10,
        padding: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 70 },
        shadowOpacity: 0.28,
        shadowRadius: 40,
        elevation: 12,
        margin: 2,
    },
    imageContainer: {
        position: 'relative',
        width: '100%',
        height: 120,
        borderTopLeftRadius: 5,
        borderTopRightRadius: 5,
        overflow: 'hidden',
        backgroundColor: '#f2f2f2',
    },
    cardImage: {
        width: '100%',
        height: '100%',
        borderTopLeftRadius: 5,
        borderTopRightRadius: 5,
        borderBottomLeftRadius: 5,
        borderBottomRightRadius: 5,
        resizeMode: 'cover',
    },
    heartIconWrap: {
        position: 'absolute',
        top: 8,
        right: 8,
        zIndex: 2,
    },
    heartCircle: {
        width: 26,
        height: 26,
        borderRadius: 18,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 2,
    },
    badgeWrap: {
        position: 'absolute',
        left: 12,
        bottom: 12,
        zIndex: 2,
    },
    badge: {
        backgroundColor: '#fff',
        borderRadius: 16,
        paddingHorizontal: 6,
        paddingVertical: 1,
        alignSelf: 'flex-start',
    },
    badgeText: {
        color: '#34A853',
        fontWeight: '600',
        fontFamily: 'Poppins-Medium',
        lineHeight: 22,
        fontSize: 9,
    },
    cardTitle: {
        fontSize: 13,
        fontWeight: '600',
        color: '#222',
        marginTop: 16,
        marginBottom: 8,
        marginHorizontal: 14,
        fontFamily: 'Poppins-Medium',
        lineHeight: 18,
    },
    priceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 14,
        marginBottom: 18,
        justifyContent: 'space-between',
        gap: 10,
    },
    currentPrice: {
        fontSize: 13,
        fontWeight: '700',
        color: '#222',
        fontFamily: 'Poppins-SemiBold',
    },
    originalPrice: {
        fontSize: 11,
        color: '#B0B0B0',
        textDecorationLine: 'line-through',
        fontFamily: 'Poppins-Regular',
        fontWeight: '400',
    },
});

export default CuratedProductCard; 