import React from 'react';
import { View, Text, TouchableOpacity, FlatList, StyleSheet, Alert, Platform } from 'react-native';
import Modal from 'react-native-modal';
import * as Animatable from 'react-native-animatable';
import { useReminderStore } from '@/store/reminderStore';
import { formatDate } from '@/utils/common';
import { scale, verticalScale, moderateScale } from 'react-native-size-matters';
import { Reminder } from '@/store/reminderStore';
import { RepeatFrequency } from '@notifee/react-native';
import { format } from 'date-fns';
import { formatTime } from '@/utils/format';

interface ViewRemindersModalProps {
    isVisible: boolean;
    onClose: () => void;
    onEdit: (reminder: Reminder) => void;
}

export const ViewRemindersModal = ({
    isVisible,
    onClose,
    onEdit
}: ViewRemindersModalProps) => {
    const { getActiveReminders, removeReminder } = useReminderStore();
    const reminders = getActiveReminders();

    const activeReminders = reminders.filter(reminder => reminder.status === 'active');

    const styles = StyleSheet.create({
        modal: {
            backgroundColor: 'white',
            padding: scale(24),
            borderRadius: scale(16),
            maxHeight: '80%',
            ...Platform.select({
                ios: {
                    shadowColor: '#000',
                    shadowOffset: {
                        width: 0,
                        height: 2,
                    },
                    shadowOpacity: 0.25,
                    shadowRadius: 3.84,
                },
                android: {
                    elevation: 5,
                },
            }),
        },
        title: {
            fontSize: moderateScale(18),
            fontFamily: Platform.OS === 'ios' ? 'Poppins-SemiBold' : 'Poppins-SemiBold',
            color: '#333',
            marginBottom: verticalScale(16),
        },
        reminderCard: {
            paddingVertical: verticalScale(12),
            borderBottomWidth: 1,
            borderBottomColor: '#eee',
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
        },
        reminderInfo: {
            flex: 1,
            marginRight: scale(12),
        },
        reminderLabel: {
            fontSize: moderateScale(14),
            fontFamily: Platform.OS === 'ios' ? 'Poppins-SemiBold' : 'Poppins-SemiBold',
            fontWeight: '500',
            marginBottom: verticalScale(4),
            color: '#333',
            includeFontPadding: false,
            textAlignVertical: 'center',
        },
        reminderTime: {
            fontSize: moderateScale(12),
            fontFamily: Platform.OS === 'ios' ? 'Poppins' : 'Poppins',
            color: '#666',
            includeFontPadding: false,
            textAlignVertical: 'center',
        },
        reminderRecurrence: {
            fontSize: moderateScale(12),
            fontFamily: Platform.OS === 'ios' ? 'Poppins' : 'Poppins',
            color: '#007aff',
            marginTop: verticalScale(4),
            includeFontPadding: false,
            textAlignVertical: 'center',
        },
        actions: {
            flexDirection: 'row',
            gap: scale(12),
        },
        actionButton: {
            padding: scale(8),
            borderRadius: scale(8),
        },
        actionText: {
            fontSize: moderateScale(14),
            fontFamily: Platform.OS === 'ios' ? 'Poppins' : 'Poppins',
            color: '#3498db',
            includeFontPadding: false,
            textAlignVertical: 'center',
        },
        deleteText: {
            color: '#e74c3c',
        },
        closeButton: {
            marginTop: verticalScale(16),
            alignSelf: 'center',
            padding: scale(12),
            borderRadius: scale(8),
            backgroundColor: '#f0f0f0',
        },
        closeText: {
            color: '#333',
            fontSize: moderateScale(14),
            fontFamily: Platform.OS === 'ios' ? 'Poppins-SemiBold' : 'Poppins-SemiBold',
            includeFontPadding: false,
            textAlignVertical: 'center',
        },
        emptyText: {
            textAlign: 'center',
            fontSize: moderateScale(14),
            fontFamily: Platform.OS === 'ios' ? 'Poppins' : 'Poppins',
            color: '#666',
            marginTop: verticalScale(20),
            includeFontPadding: false,
            textAlignVertical: 'center',
        },
        noRemindersText: {
            fontSize: moderateScale(14),
            fontFamily: Platform.OS === 'ios' ? 'Poppins' : 'Poppins',
            color: '#666',
            textAlign: 'center',
            marginVertical: verticalScale(20),
        },
    });

    const handleDelete = (id: string) => {
        Alert.alert(
            'Delete Reminder',
            'Are you sure you want to delete this reminder?',
            [
                {
                    text: 'Cancel',
                    style: 'cancel',
                },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        await removeReminder(id);
                    },
                },
            ]
        );
    };

    const getRecurrenceText = (recurrence: RepeatFrequency | 'none') => {
        if (recurrence === 'none') return '';

        switch (recurrence) {
            case RepeatFrequency.HOURLY:
                return 'Repeats hourly';
            case RepeatFrequency.DAILY:
                return 'Repeats daily';
            case RepeatFrequency.WEEKLY:
                return 'Repeats weekly';
            default:
                return '';
        }
    };

    return (
        <>
            {isVisible && (
                <Modal
                    isVisible={isVisible}
                    onBackdropPress={onClose}
                    onBackButtonPress={onClose}
                    style={{ margin: 0, justifyContent: 'flex-end' }}
                    animationIn="slideInUp"
                    animationOut="slideOutDown"
                    backdropTransitionInTiming={300}
                    backdropTransitionOutTiming={300}
                    useNativeDriver={true}
                    hideModalContentWhileAnimating={true}
                >
                    <View style={styles.modal}>
                        <Text style={styles.title}>Your Active Reminders</Text>
                        {activeReminders.length === 0 ? (
                            <Text style={styles.noRemindersText}>No active reminders</Text>
                        ) : (
                            <FlatList
                                data={activeReminders}
                                keyExtractor={(item) => item.id}
                                renderItem={({ item }) => (
                                    <View style={styles.reminderCard}>
                                        <View style={styles.reminderInfo}>
                                            <Text style={styles.reminderLabel}>{item.title}</Text>
                                            <Text style={styles.reminderTime}>
                                                {formatDate(new Date(item.date))} at{' '}
                                                {formatTime(new Date(item.date))}
                                            </Text>
                                            {item.recurrence !== 'none' && (
                                                <Text style={styles.reminderRecurrence}>
                                                    {getRecurrenceText(item.recurrence)}
                                                </Text>
                                            )}
                                        </View>

                                        <View style={styles.actions}>
                                            <TouchableOpacity
                                                style={styles.actionButton}
                                                onPress={() => {
                                                    onClose();
                                                    onEdit(item);
                                                }}
                                                activeOpacity={0.7}
                                            >
                                                <Text style={styles.actionText}>✏️ Edit</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                style={styles.actionButton}
                                                onPress={() => handleDelete(item.id)}
                                                activeOpacity={0.7}
                                            >
                                                <Text style={[styles.actionText, styles.deleteText]}>
                                                    🗑 Delete
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                )}
                            />
                        )}
                        <TouchableOpacity
                            style={styles.closeButton}
                            onPress={onClose}
                            activeOpacity={0.7}
                        >
                            <Text style={styles.closeText}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </Modal>
            )}
        </>
    );
};
