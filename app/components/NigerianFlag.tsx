import React from 'react';
import { View, StyleSheet } from 'react-native';

interface NigerianFlagProps {
    size?: number;
}

export default function NigerianFlag({ size = 24 }: NigerianFlagProps) {
    const stripeWidth = size / 3;

    return (
        <View style={[styles.container, { width: size, height: size * 0.75 }]}>
            <View style={[styles.stripe, { width: stripeWidth, backgroundColor: '#008751' }]} />
            <View style={[styles.stripe, { width: stripeWidth, backgroundColor: '#FFFFFF' }]} />
            <View style={[styles.stripe, { width: stripeWidth, backgroundColor: '#008751' }]} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        overflow: 'hidden',
        borderRadius: 2,
    },
    stripe: {
        flex: 1,
        height: '100%',
    },
}); 