import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';

interface EmptyStateProps {
    title?: string;
    subtitle?: string;
    buttonText?: string;
    onButtonPress?: () => void;
    image?: any; // require or { uri }
}

const EmptyState: React.FC<EmptyStateProps> = ({
    title = 'No product here yet',
    subtitle = 'Browse through other categories for more products',
    buttonText = 'Continue Shopping',
    onButtonPress,
    image = require('@/assets/images/emptyshop.png'), // Replace with your SVG/PNG asset
}) => {
    return (
        <View style={styles.container}>
            <Image source={image} style={styles.image} resizeMode="contain" />
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
            {/* <TouchableOpacity style={styles.button} onPress={onButtonPress}>
                <Text style={styles.buttonText}>{buttonText}</Text>
            </TouchableOpacity> */}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    image: {
        width: 120,
        height: 120,
        marginBottom: 24,
    },
    title: {
        fontSize: 22,
        fontWeight: '700',
        color: '#222',
        marginBottom: 8,
        textAlign: 'center',
        fontFamily: 'Poppins-Bold',
    },
    subtitle: {
        fontSize: 16,
        color: '#888',
        marginBottom: 32,
        textAlign: 'center',
        fontFamily: 'Poppins-Regular',
    },
    button: {
        backgroundColor: '#1769FF',
        borderRadius: 32,
        paddingVertical: 18,
        paddingHorizontal: 32,
        width: '100%',
        alignItems: 'center',
        shadowColor: '#1769FF',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.18,
        shadowRadius: 24,
        elevation: 8,
    },
    buttonText: {
        color: '#fff',
        fontSize: 20,
        fontWeight: '600',
        fontFamily: 'Poppins-SemiBold',
    },
});

export default EmptyState; 