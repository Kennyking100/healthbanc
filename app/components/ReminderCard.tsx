import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '@/context/ThemeContext';

interface ReminderCardProps {
    title: string;
    date: string;
    time: string;
    frequency: string;
    color?: string;
    onPress?: () => void;
    onMorePress?: () => void;
}

const ReminderCard = ({
    title,
    date,
    time,
    frequency,
    color = '#007AFF',
    onPress,
    onMorePress,
}: ReminderCardProps) => {
    const { theme } = useTheme();
    const colors = theme.colors;

    return (
        <TouchableOpacity
            style={[styles.container, { backgroundColor: colors.surface }]}
            onPress={onPress}
            activeOpacity={0.7}
        >
            <View style={styles.contentContainer}>
                <Text style={[styles.title, { color }]}>{title}</Text>

                <View style={styles.detailsContainer}>
                    <View style={styles.detailRow}>
                        <Feather name="calendar" size={16} color={colors.textSecondary} />
                        <Text style={[styles.detailText, { color: colors.textSecondary }]}>{date}</Text>
                    </View>

                    <View style={styles.detailRow}>
                        <Feather name="clock" size={16} color={colors.textSecondary} />
                        <Text style={[styles.detailText, { color: colors.textSecondary }]}>{time}</Text>
                    </View>

                    <View style={styles.detailRow}>
                        <Feather name="repeat" size={16} color={colors.textSecondary} />
                        <Text style={[styles.detailText, { color: colors.textSecondary }]}>{frequency}</Text>
                    </View>
                </View>
            </View>

            <TouchableOpacity onPress={onMorePress} style={styles.moreButton}>
                <Feather name="more-vertical" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    container: {
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        flexDirection: 'row',
        alignItems: 'flex-start',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 3,
    },
    contentContainer: {
        flex: 1,
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 12,
    },
    detailsContainer: {
        gap: 8,
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    detailText: {
        fontSize: 14,
    },
    moreButton: {
        padding: 4,
    },
});

export default ReminderCard; 