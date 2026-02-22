import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    SafeAreaView,
    Platform,
    Switch,
    Alert,
    Modal,
    Pressable,
    ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useReminderStore } from '@/store/reminderStore';
import DateTimePicker from '@react-native-community/datetimepicker';
import { format } from 'date-fns';
import { RepeatFrequency } from '@notifee/react-native';
import { Picker } from '@react-native-picker/picker';
import { useTheme } from '@/context/ThemeContext';
import { useLogger } from '@/context/LogtailProvider';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import Header from '@/components/ui/header';
import { formatTime } from '@/utils/format';

const REPEAT_OPTIONS = [
    { label: 'Never', value: 'none' },
    { label: 'Hourly', value: RepeatFrequency.HOURLY },
    { label: 'Daily', value: RepeatFrequency.DAILY },
    { label: 'Weekly', value: RepeatFrequency.WEEKLY },
];

export default function NewReminderScreen() {
    const router = useRouter();
    const { theme } = useTheme();
    const colors = theme.colors;
    const { setMetadata, log } = useLogger();
    const {
        addReminder,
        checkNotificationPermissions,
        requestNotificationPermissions
    } = useReminderStore();
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [date, setDate] = useState(() => new Date());
    const [tempDate, setTempDate] = useState(date); // Temporary date for picker
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [showTimePicker, setShowTimePicker] = useState(false);
    const [recurrence, setRecurrence] = useState<RepeatFrequency | 'none'>('none');
    const [showRecurrencePicker, setShowRecurrencePicker] = useState(false);
    const [enableNotifications, setEnableNotifications] = useState(true);
    const [hasPicked, setHasPicked] = useState(false);

    const handleSave = async () => {
        if (!title) {
            Alert.alert('Required', 'Please enter a reminder label');
            return;
        }

        try {
            // If notifications are enabled, check/request permissions
            if (enableNotifications) {
                const hasPermissions = await checkNotificationPermissions();
                if (!hasPermissions) {
                    const granted = await requestNotificationPermissions();
                    if (!granted) {
                        Alert.alert(
                            'Notifications Disabled',
                            'Reminder will be created but notifications will not be shown. You can enable notifications in settings later.',
                            [{ text: 'OK' }]
                        );
                    }
                }
            }

            // Create reminder
            // await addReminder({
            //     title,
            //     body: description,
            //     date: date.toISOString(),
            //     recurrence,
            //     enableNotifications
            // });
            await addReminder({
                title,
                body: description,
                date: date.toISOString(),
                recurrence,
                enableNotifications: true,
                setAlarm: enableNotifications, // Set device alarm
                alarmTone: 'default',
                vibrate: enableNotifications ? true : false,
                snoozeEnabled: enableNotifications ? true : false,
                snoozeDuration: enableNotifications ? 5 : 0, // 10 minutes
                alarmDuration: enableNotifications ? 120 : 0 // 2 minutes
            });
            router.back();
        } catch (error) {
            // Enhanced error logging with full details
            const errorDetails = {
                error: error instanceof Error ? {
                    name: error.name,
                    message: error.message,
                    code: (error as any).code,
                    stack: error.stack,
                } : error,
                inputParams: {
                    title,
                    description,
                    date: date.toISOString(),
                    recurrence,
                    enableNotifications,
                },
            };

            console.error('[NewReminderScreen] Error adding Reminder:', errorDetails);
            log('Error adding Reminder:', 'error', errorDetails);

            // Extract user-friendly error message
            let errorMessage = 'Failed to create reminder. Please check your input and try again.';
            if (error instanceof Error) {
                errorMessage = error.message || errorMessage;
            } else if (typeof error === 'string') {
                errorMessage = error;
            } else if (error && typeof error === 'object' && 'message' in error) {
                errorMessage = String(error.message);
            }

            Alert.alert('Reminder', errorMessage);
        }
    };

    const formatDate = (date: Date) => {
        return format(date, 'MMM d, yyyy');
    };

    const handleDateChange = (selectedDate: Date | undefined) => {
        if (!selectedDate) return;

        // Create a new date that preserves the current time but updates the date
        const newTempDate = new Date(tempDate);
        newTempDate.setFullYear(selectedDate.getFullYear());
        newTempDate.setMonth(selectedDate.getMonth());
        newTempDate.setDate(selectedDate.getDate());

        setTempDate(newTempDate);
        setHasPicked(true);
    };

    const handleTimeChange = (selectedDate: Date | undefined) => {
        if (!selectedDate) return;

        // Create a new date that preserves the current date but updates the time
        const newTempDate = new Date(tempDate);
        newTempDate.setHours(selectedDate.getHours());
        newTempDate.setMinutes(selectedDate.getMinutes());
        newTempDate.setSeconds(0);
        newTempDate.setMilliseconds(0);

        setTempDate(newTempDate);
        setHasPicked(true);
    };

    const handleDateDone = () => {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const selectedDay = new Date(tempDate.getFullYear(), tempDate.getMonth(), tempDate.getDate());

        if (selectedDay < today) {
            Alert.alert('Invalid Date', 'Please select a future date');
            return;
        }

        // If selected date is today, ensure time is not in the past
        if (selectedDay.getTime() === today.getTime()) {
            const currentTime = tempDate.getTime();
            if (currentTime < now.getTime()) {
                Alert.alert('Invalid Time', 'Please select a future time');
                return;
            }
        }

        setDate(tempDate);
        setShowDatePicker(false);
    };

    const handleTimeDone = () => {
        const now = new Date();
        const selectedTime = new Date(tempDate);

        // If selected date is today, validate the time
        const isToday = tempDate.getDate() === now.getDate() &&
            tempDate.getMonth() === now.getMonth() &&
            tempDate.getFullYear() === now.getFullYear();

        if (isToday && selectedTime.getTime() <= now.getTime()) {
            Alert.alert('Invalid Time', 'Please select a future time');
            return;
        }

        setDate(tempDate);
        setShowTimePicker(false);
    };

    const handleDateCancel = () => {
        setTempDate(date); // Reset to original date
        setShowDatePicker(false);
    };

    const handleTimeCancel = () => {
        setTempDate(date); // Reset to original date
        setShowTimePicker(false);
    };

    const renderPickerModal = (
        visible: boolean,
        onCancel: () => void,
        onDone: () => void,
        children: React.ReactNode
    ) => {
        if (Platform.OS === 'ios') {
            return (
                <Modal
                    visible={visible}
                    transparent
                    animationType="slide"
                >
                    <Pressable
                        style={[styles.modalOverlay, { backgroundColor: 'rgba(0, 0, 0, 0.5)' }]}
                        onPress={hasPicked ? onDone : onCancel}
                    >
                        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
                            <View style={styles.modalHeader}>
                                <TouchableOpacity onPress={onCancel}>
                                    <Text style={[styles.modalCancelButton, { color: colors.primary }]}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity onPress={onDone}>
                                    <Text style={[styles.modalDoneButton, { color: colors.primary }]}>Done</Text>
                                </TouchableOpacity>
                            </View>
                            {children}
                        </View>
                    </Pressable>
                </Modal>
            );
        }
        return children;
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.white }]}>
            {/* Header */}
            <Header title="Set my reminder" />
            <KeyboardAwareScrollView
                style={styles.form}
                contentContainerStyle={{ flexGrow: 1 }}
                showsVerticalScrollIndicator={false}
                enableOnAndroid={true}
                enableAutomaticScroll={true}
                extraHeight={Platform.OS === 'ios' ? 50 : 100}
                extraScrollHeight={Platform.OS === 'ios' ? 50 : 100}
                keyboardOpeningTime={150}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
            >

                <View style={[styles.form, { backgroundColor: colors.background }]}>
                    {/* Label Input */}
                    <View style={styles.inputGroup}>
                        <View style={styles.labelContainer}>
                            <Text style={[styles.label, { color: colors.text }]}>Label</Text>
                            <Text style={[styles.required, { color: colors.error }]}>*</Text>
                        </View>
                        <TextInput
                            style={[
                                styles.input,
                                {
                                    backgroundColor: colors.surface,
                                    color: colors.black,
                                    borderColor: colors.border
                                }
                            ]}
                            value={title}
                            onChangeText={setTitle}
                            placeholder="Enter reminder label"
                            placeholderTextColor={colors.textSecondary}
                        />
                    </View>

                    {/* Description Input */}
                    <View style={styles.inputGroup}>
                        <View style={styles.labelContainer}>
                            <Text style={[styles.label, { color: colors.text }]}>Description</Text>
                            <Text style={[styles.optional, { color: colors.textSecondary }]}>(Optional)</Text>
                        </View>
                        <TextInput
                            style={[
                                styles.input,
                                styles.descriptionInput,
                                {
                                    backgroundColor: colors.surface,
                                    color: colors.text,
                                    borderColor: colors.border
                                }
                            ]}
                            value={description}
                            onChangeText={setDescription}
                            placeholder="Enter reminder description "
                            placeholderTextColor={colors.textSecondary}
                            multiline
                            numberOfLines={3}
                        />
                    </View>
                    {/* Date Picker */}
                    <View style={styles.inputGroup}>
                        <Text style={[styles.label, { color: colors.black }]}>Date</Text>
                        <TouchableOpacity
                            style={[
                                styles.pickerButton,
                                {
                                    backgroundColor: colors.surface,
                                    borderColor: colors.border
                                }
                            ]}
                            onPress={() => {
                                setTempDate(new Date()); // Always use current time
                                setHasPicked(false);
                                setShowDatePicker(true);
                            }}
                        >
                            <Text style={[styles.pickerButtonText, { color: colors.black }]}>{formatDate(date)}</Text>
                            <Feather name="calendar" size={20} color={colors.textSecondary} />
                        </TouchableOpacity>
                    </View>
                    {/* Time Picker */}
                    <View style={styles.inputGroup}>
                        <Text style={[styles.label, { color: colors.text }]}>Time</Text>
                        <TouchableOpacity
                            style={[
                                styles.pickerButton,
                                {
                                    backgroundColor: colors.surface,
                                    borderColor: colors.border
                                }
                            ]}
                            onPress={() => {
                                // Ensure tempDate has the current time from the actual date
                                const newTempDate = new Date(date);
                                setTempDate(newTempDate);
                                setHasPicked(false);
                                setShowTimePicker(true);
                            }}
                        >
                            <Text style={[styles.pickerButtonText, { color: colors.black }]}>{formatTime(date)}</Text>
                            <Feather name="chevron-down" size={20} color={colors.textSecondary} />
                        </TouchableOpacity>
                    </View>



                    {/* Repeat Picker */}
                    <View style={styles.inputGroup}>
                        <Text style={[styles.label, { color: colors.black }]}>Repeat</Text>
                        <TouchableOpacity
                            style={[
                                styles.pickerButton,
                                {
                                    backgroundColor: colors.surface,
                                    borderColor: colors.border
                                }
                            ]}
                            onPress={() => setShowRecurrencePicker(true)}
                        >
                            <Text style={[styles.pickerButtonText, { color: colors.black }]}>
                                {REPEAT_OPTIONS.find(opt => opt.value === recurrence)?.label || 'Never'}
                            </Text>
                            <Feather name="chevron-down" size={20} color={colors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    {/* Notifications Toggle */}
                    <View style={styles.toggleGroup}>
                        <Text style={[styles.label, { color: colors.black }]}>Get alarms for this reminder</Text>
                        <Switch
                            value={enableNotifications}
                            onValueChange={setEnableNotifications}
                            trackColor={{ false: colors.border, true: colors.primary }}
                            thumbColor={colors.surface}
                        />
                    </View>
                </View>

                {/* Save Button */}
                <TouchableOpacity
                    style={[
                        styles.saveButton,
                        !title && styles.saveButtonDisabled,
                        { backgroundColor: title ? colors.primary : colors.border }
                    ]}
                    onPress={handleSave}
                    disabled={!title}
                >
                    <Text style={[styles.saveButtonText, { color: colors.white }]}>Save Reminder</Text>
                </TouchableOpacity>

                {/* Date Picker */}
                {renderPickerModal(
                    showDatePicker,
                    handleDateCancel,
                    handleDateDone,
                    Platform.OS === 'ios' ? (
                        <DateTimePicker
                            value={tempDate}
                            mode="date"
                            display="spinner"
                            minimumDate={new Date()}
                            onChange={(event, selectedDate) => {
                                if (selectedDate) {
                                    handleDateChange(selectedDate);
                                }
                            }}
                            style={styles.picker}
                            textColor={colors.staticBlack}
                        />
                    ) : showDatePicker && (
                        <DateTimePicker
                            value={tempDate}
                            mode="date"
                            display="default"
                            minimumDate={new Date()}
                            onChange={(event, selectedDate) => {
                                if (event.type === 'set' && selectedDate) {
                                    // Update immediately and commit to date
                                    const newDate = new Date(date);
                                    newDate.setFullYear(selectedDate.getFullYear());
                                    newDate.setMonth(selectedDate.getMonth());
                                    newDate.setDate(selectedDate.getDate());

                                    setDate(newDate);
                                    setTempDate(newDate);
                                    setShowDatePicker(false); // Close picker
                                } else if (event.type === 'dismissed') {
                                    setShowDatePicker(false);
                                }
                            }}

                            textColor={colors.staticBlack}
                        />
                    )
                )}

                {/* Time Picker */}
                {renderPickerModal(
                    showTimePicker,
                    handleTimeCancel,
                    handleTimeDone,
                    Platform.OS === 'ios' ? (
                        <DateTimePicker
                            value={tempDate}
                            mode="time"
                            display="spinner"
                            onChange={(event, selectedDate) => {
                                if (selectedDate) {
                                    handleTimeChange(selectedDate);
                                }
                            }}
                            style={styles.picker}
                            textColor={colors.staticBlack}
                        />
                    ) : showTimePicker && (
                        <DateTimePicker
                            value={tempDate}
                            mode="time"
                            display="default"
                            onChange={(event, selectedDate) => {
                                if (event.type === 'set' && selectedDate) {
                                    const newDate = new Date(date);
                                    newDate.setHours(selectedDate.getHours());
                                    newDate.setMinutes(selectedDate.getMinutes());
                                    newDate.setSeconds(0);
                                    newDate.setMilliseconds(0);

                                    setDate(newDate);
                                    setTempDate(newDate);
                                    setShowTimePicker(false);
                                } else if (event.type === 'dismissed') {
                                    setShowTimePicker(false);
                                }
                            }}

                            textColor={colors.staticBlack}
                        />
                    )
                )}

                {/* Recurrence Picker */}
                <Modal
                    visible={showRecurrencePicker}
                    transparent
                    animationType="slide"
                >
                    <Pressable
                        style={[styles.modalOverlay, { backgroundColor: 'rgba(0, 0, 0, 0.5)' }]}
                        onPress={() => setShowRecurrencePicker(false)}
                    >
                        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
                            <View style={styles.modalHeader}>
                                <TouchableOpacity onPress={() => setShowRecurrencePicker(false)}>
                                    <Text style={[styles.modalCancelButton, { color: colors.primary }]}>Cancel</Text>
                                </TouchableOpacity>
                                <Text style={[styles.modalTitle, { color: colors.black }]}>Select Repeat</Text>
                                <TouchableOpacity onPress={() => setShowRecurrencePicker(false)}>
                                    <Text style={[styles.modalDoneButton, { color: colors.primary }]}>Done</Text>
                                </TouchableOpacity>
                            </View>
                            <ScrollView style={styles.repeatList}>
                                {REPEAT_OPTIONS.map((option) => (
                                    <TouchableOpacity
                                        key={option.value}
                                        style={[styles.repeatItem, { borderBottomColor: colors.border }]}
                                        onPress={() => {
                                            setRecurrence(option.value as RepeatFrequency | 'none');
                                            setShowRecurrencePicker(false);
                                        }}
                                    >
                                        <Text style={[styles.repeatItemText, { color: colors.black }]}>
                                            {option.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>
                    </Pressable>
                </Modal>
            </KeyboardAwareScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    backButton: {
        padding: 8,
        marginRight: 8,
    },
    headerTitle: {
        fontSize: 24,
        fontFamily: 'Poppins-SemiBold',
    },
    form: {
        flex: 1,
        padding: 16,
    },
    inputGroup: {
        marginBottom: 20,
    },
    labelContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    label: {
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
        marginRight: 4,
    },
    required: {
        fontSize: 16,
    },
    optional: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
    },
    input: {
        height: 48,
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 12,
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
    },
    descriptionInput: {
        height: 100,
        textAlignVertical: 'top',
        paddingTop: 12,
    },
    pickerButton: {
        height: 48,
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    pickerButtonText: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
    },
    toggleGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    saveButton: {
        margin: 16,
        height: 48,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    saveButtonDisabled: {
        opacity: 0.5,
    },
    saveButtonText: {
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold',
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    modalContent: {
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        paddingBottom: 20,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E5EA',
    },
    modalCancelButton: {
        fontSize: 17,
    },
    modalDoneButton: {
        fontSize: 17,
        fontWeight: '600',
    },
    picker: {
        backgroundColor: '#FFFFFF',
    },
    modalTitle: {
        fontSize: 18,
        fontFamily: 'Poppins-SemiBold',
    },
    repeatList: {
        maxHeight: 300,
    },
    repeatItem: {
        paddingVertical: 16,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
    },
    repeatItemText: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
    },
}); 