import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/context/ThemeContext';

interface SectionHeaderProps {
    title: string;
}

const SectionHeader: React.FC<SectionHeaderProps> = ({ title }) => {
    const { theme } = useTheme();
    return (
        <View style={[styles.headerContainer, { backgroundColor: theme.colors.background }]}>
            <Text style={[styles.headerText, { color: theme.colors.text }]}>{title}</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    headerContainer: {
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    headerText: {
        fontSize: 18,
        fontWeight: 'bold',
    },
});

export default SectionHeader;