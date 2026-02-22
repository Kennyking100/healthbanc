import React from 'react';
import { View, StyleSheet, ViewProps, Text } from 'react-native';

interface CuratedCardProps extends ViewProps {
    children: React.ReactNode;
    style?: any;
}

const CuratedCard: React.FC<CuratedCardProps> = ({ children, style, ...props }) => {
    return (
        <View style={[styles.card, style]} {...props}>
            {children}
        </View>
    );
};

interface CuratedBadgeProps {
    children: React.ReactNode;
    style?: any;
}

export const CuratedBadge: React.FC<CuratedBadgeProps> = ({ children, style }) => (
    <View style={[styles.badge, style]}>
        <Text style={styles.badgeText}>{children}</Text>
    </View>
);

const styles = StyleSheet.create({
    card: {
        borderRadius: 16,
        backgroundColor: '#fff',
        shadowOffset: { width: 10, height: -120 },
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 30,
        elevation: 3,
    },
    badge: {
        backgroundColor: '#fff',
        borderRadius: 20,
        paddingHorizontal: 15,
        paddingVertical: 6,
        borderWidth: 1,
        borderColor: '#eee',
        alignSelf: 'flex-start',
    },
    badgeText: {
        fontSize: 12,
        color: '#34A853',
        fontWeight: '600',
    },
});

export default CuratedCard; 