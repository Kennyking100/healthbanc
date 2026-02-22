import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    SafeAreaView,
    Alert,
    LayoutAnimation,
    Platform,
    UIManager,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import ReminderCard, { ReminderCardProps } from '@/components/ReminderCard';
import { useReminderStore, Reminder } from '@/store/reminderStore';
import { format } from 'date-fns';
import { RepeatFrequency } from '@notifee/react-native';
import Header from '@/components/ui/header';
import { useTheme } from '@/context/ThemeContext';

// Enable LayoutAnimation for Android
if (Platform.OS === 'android') {
    if (UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
    }
}

export default function RemindersScreen() {
    const router = useRouter();
    const { theme } = useTheme();
    const colors = theme.colors;
    const {
        getCurrentUserReminders,
        removeReminder,
        checkNotificationPermissions,
        requestNotificationPermissions
    } = useReminderStore();
    const [showPastReminders, setShowPastReminders] = useState(false);

    const allReminders = getCurrentUserReminders();
    const now = new Date().getTime();

    // Split reminders into active and past
    const activeReminders = allReminders.filter(reminder => {
        const reminderDate = new Date(reminder.date).getTime();
        return reminder.status === 'active' &&
            (reminderDate > now || reminder.recurrence !== 'none');
    });

    const pastReminders = allReminders.filter(reminder => {
        const reminderDate = new Date(reminder.date).getTime();
        return reminder.status === 'concluded' ||
            (reminderDate <= now && reminder.recurrence === 'none');
    });

    useEffect(() => {
        checkPermissions();
    }, []);

    const checkPermissions = async () => {
        const hasPermissions = await checkNotificationPermissions();
        if (!hasPermissions) {
            const granted = await requestNotificationPermissions();
            if (!granted) {
                Alert.alert(
                    'Notifications Required',
                    'Please enable notifications to use reminders effectively.',
                    [{ text: 'OK', onPress: () => router.back() }]
                );
            }
        }
    };

    const handleAddNew = () => {
        router.push('/reminders/new');
    };

    const handleReminderPress = (id: string) => {
        handleMorePress(id);
    };

    const handleMorePress = (id: string) => {
        Alert.alert(
            'Reminder Options',
            'What would you like to do with this reminder?',
            [
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => handleDeleteReminder(id),
                },
                {
                    text: 'Cancel',
                    style: 'cancel',
                },
            ],
        );
    };

    const handleDeleteReminder = async (id: string) => {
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
                        try {
                            await removeReminder(id);
                        } catch (error) {
                            Alert.alert('Reminder', 'Failed to delete reminder');
                        }
                    },
                },
            ],
        );
    };

    const formatReminderDate = (dateString: string) => {
        const date = new Date(dateString);
        return format(date, 'EEEE, do MMMM, yyyy');
    };

    const formatReminderTime = (dateString: string) => {
        const date = new Date(dateString);
        return format(date, 'h:mm a');
    };

    const togglePastReminders = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setShowPastReminders(!showPastReminders);
    };

    const getFrequencyText = (recurrence: RepeatFrequency | 'none'): string => {
        switch (recurrence) {
            case RepeatFrequency.HOURLY:
                return 'Hourly';
            case RepeatFrequency.DAILY:
                return 'Daily';
            case RepeatFrequency.WEEKLY:
                return 'Weekly';
            case 'none':
            default:
                return 'Once';
        }
    };

    // Colors for reminders
    const reminderColors = ['#007AFF', '#34C759', '#FF9500', '#AF52DE'];

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.white }]}>
            <Header title="My Reminders" />

            {/* Active Reminders Section */}
            <View style={[styles.activeSection, { backgroundColor: colors.background }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', flex: 1, alignItems: 'center', backgroundColor: theme.colors.white, paddingHorizontal: 5, paddingVertical: 20 }}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Active reminder</Text>

                    <TouchableOpacity
                        style={[styles.addButton, { backgroundColor: colors.primary }]}
                        onPress={handleAddNew}
                    >
                        <Feather name="plus" size={20} color={colors.white} />
                        <Text style={[styles.addButtonText, { color: colors.white }]}>Add New</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Reminders List */}
            <ScrollView style={[styles.remindersList, { backgroundColor: colors.background }]}>
                {activeReminders.length === 0 && pastReminders.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Feather name="calendar" size={48} color={colors.textSecondary} />
                        <Text style={[styles.emptyStateText, { color: colors.text }]}>No reminders yet</Text>
                        <Text style={[styles.emptyStateSubtext, { color: colors.textSecondary }]}>
                            Add a new reminder to get started
                        </Text>
                    </View>
                ) : (
                    <>
                        {/* Active Reminders */}
                        {activeReminders.map((reminder, index) => (
                            <ReminderCard
                                key={reminder.id}
                                id={reminder.id}
                                title={reminder.title}
                                date={formatReminderDate(reminder.date)}
                                time={formatReminderTime(reminder.date)}
                                frequency={getFrequencyText(reminder.recurrence)}
                                color={reminderColors[index % reminderColors.length]}
                                description={reminder.body}
                                onDelete={() => handleDeleteReminder(reminder.id)}
                            />
                        ))}

                        {/* Past Reminders Section */}
                        {pastReminders.length > 0 && (
                            <View style={[styles.pastRemindersSection, { backgroundColor: colors.background }]}>
                                <TouchableOpacity
                                    style={[styles.pastRemindersHeader, { backgroundColor: colors.surface }]}
                                    onPress={togglePastReminders}
                                >
                                    <Text style={[styles.pastRemindersTitle, { color: colors.text }]}>
                                        Past Reminders ({pastReminders.length})
                                    </Text>
                                    <Feather
                                        name={showPastReminders ? 'chevron-up' : 'chevron-down'}
                                        size={20}
                                        color={colors.textSecondary}
                                    />
                                </TouchableOpacity>

                                {showPastReminders && (
                                    <View style={styles.pastRemindersList}>
                                        {pastReminders.map((reminder, index) => (
                                            <ReminderCard
                                                key={reminder.id}
                                                id={reminder.id}
                                                title={reminder.title}
                                                date={formatReminderDate(reminder.date)}
                                                time={formatReminderTime(reminder.date)}
                                                frequency={getFrequencyText(reminder.recurrence)}
                                                color={colors.textSecondary}
                                                description={reminder.body}
                                                onDelete={() => handleDeleteReminder(reminder.id)}
                                            />
                                        ))}
                                    </View>
                                )}
                            </View>
                        )}
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    activeSection: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 16,
    },
    sectionTitle: {
        fontSize: 18,
        fontFamily: 'Poppins-SemiBold',
    },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 12,
        borderRadius: 8,
        gap: 8,
    },
    addButtonText: {
        fontSize: 14,
        fontFamily: 'Poppins-Medium',
    },
    remindersList: {
        flex: 1,
        paddingHorizontal: 24,
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 48,
    },
    emptyStateText: {
        fontSize: 18,
        fontFamily: 'Poppins-SemiBold',
        marginTop: 16,
    },
    emptyStateSubtext: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        marginTop: 8,
    },
    pastRemindersSection: {
        marginTop: 24,
    },
    pastRemindersHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 8,
        marginBottom: 12,
    },
    pastRemindersTitle: {
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
    },
    pastRemindersList: {
        marginTop: 8,
    },
}); 