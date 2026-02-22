import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { useReminderStore } from '@/store/reminderStore';
import { Feather } from '@expo/vector-icons';

interface ActiveAlarmModalProps {
    isVisible: boolean;
    onClose: () => void;
}

export default function ActiveAlarmModal({ isVisible, onClose }: ActiveAlarmModalProps) {
    const { theme } = useTheme();
    const { colors } = theme;
    const { currentlyPlayingAlarm, stopAlarmSound, cancelAlarm, snoozeAlarm, getCurrentUserReminders } = useReminderStore();

    const handleStopAlarm = async () => {
        if (currentlyPlayingAlarm) {
            await stopAlarmSound(currentlyPlayingAlarm);
            await cancelAlarm(currentlyPlayingAlarm);
            onClose();
        }
    };

    const handleSnooze = async () => {
        if (currentlyPlayingAlarm) {
            await stopAlarmSound(currentlyPlayingAlarm);
            await snoozeAlarm(currentlyPlayingAlarm);
            onClose();
        }
    };

    const currentReminder = currentlyPlayingAlarm
        ? getCurrentUserReminders().find(r => r.id === currentlyPlayingAlarm)
        : null;

    if (!currentReminder) return null;

    return (
        <Modal
            visible={isVisible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={[styles.container, { backgroundColor: 'rgba(0, 0, 0, 0.5)' }]}>
                <View style={[styles.content, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.title, { color: colors.text }]}>🚨 {currentReminder.title}</Text>
                    <Text style={[styles.description, { color: colors.textSecondary }]}>
                        {currentReminder.body || 'Time for your reminder!'}
                    </Text>

                    <View style={styles.buttonContainer}>
                        <TouchableOpacity
                            style={[styles.button, { backgroundColor: colors.primary }]}
                            onPress={handleStopAlarm}
                        >
                            <Feather name="stop-circle" size={24} color="#fff" />
                            <Text style={styles.buttonText}>Stop</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.button, { backgroundColor: colors.secondary }]}
                            onPress={handleSnooze}
                        >
                            <Feather name="clock" size={24} color="#fff" />
                            <Text style={styles.buttonText}>Snooze</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        width: '90%',
        padding: 24,
        borderRadius: 16,
        alignItems: 'center',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 12,
        textAlign: 'center',
    },
    description: {
        fontSize: 16,
        marginBottom: 24,
        textAlign: 'center',
    },
    buttonContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        width: '100%',
    },
    button: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 12,
        minWidth: 120,
        justifyContent: 'center',
        gap: 8,
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
}); 