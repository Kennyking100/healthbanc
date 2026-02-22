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
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useReminderStore } from '@/store/reminderStore';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { format } from 'date-fns';
import { RepeatFrequency } from '@notifee/react-native';
import { Picker } from '@react-native-picker/picker';
import { useTheme } from '@/context/ThemeContext';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import Header from '@/components/ui/header';
import { formatTime } from '@/utils/format';

const REPEAT_OPTIONS = [
    { label: 'Never', value: 'none' },
    { label: 'Hourly', value: RepeatFrequency.HOURLY },
    { label: 'Daily', value: RepeatFrequency.DAILY },
    { label: 'Weekly', value: RepeatFrequency.WEEKLY },
];

export default function EditReminderScreen() {
    const router = useRouter();
    const { theme } = useTheme();
    const colors = theme.colors;
    const { id } = useLocalSearchParams();
    const {
        getCurrentUserReminders,
        updateReminder,
        checkNotificationPermissions,
        requestNotificationPermissions,
        computeNextReminderDate
    } = useReminderStore();

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [date, setDate] = useState(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [showTimePicker, setShowTimePicker] = useState(false);
    const [recurrence, setRecurrence] = useState<RepeatFrequency | 'none'>('none');
    const [showRecurrencePicker, setShowRecurrencePicker] = useState(false);
    const [enableNotifications, setEnableNotifications] = useState(true);

    const [tempDate, setTempDate] = useState(date);
    const [pickerKey, setPickerKey] = useState(Date.now());
    const [hasPicked, setHasPicked] = useState(false);

    // Load reminder data
    useEffect(() => {
        const reminder = getCurrentUserReminders().find(r => r.id === id);
        if (!reminder) {
            Alert.alert('Reminder ', 'Reminder not found');
            router.back();
            return;
        }

        setTitle(reminder.title);
        setDescription(reminder.body || '');
        setDate(new Date(reminder.date));
        setRecurrence(reminder.recurrence);
        setEnableNotifications(reminder.status === 'active');
    }, [id]);

    const handleSave = async () => {
        if (!title) {
            Alert.alert('Required', 'Please enter a reminder label');
            return;
        }

        try {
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

            await updateReminder(id as string, {
                title,
                body: description,
                date: date.toISOString(),
                recurrence,
                status: enableNotifications ? 'active' : 'inactive'
            });

            router.back();
        } catch (error: any) {
            const friendly = typeof error?.message === 'string' ? error.message : 'Failed to update reminder';
            Alert.alert('Update Failed', friendly);
        }
    };

    const formatDate = (date: Date) => {
        return format(date, 'MMM d, yyyy');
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

    const handleDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
        if (!selectedDate) return;
        // Create a new date that preserves the current time but updates the date
        const newTempDate = new Date(tempDate);
        newTempDate.setFullYear(selectedDate.getFullYear());
        newTempDate.setMonth(selectedDate.getMonth());
        newTempDate.setDate(selectedDate.getDate());
        setTempDate(newTempDate);
        setHasPicked(true);
    };
    const handleDateDone = () => {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const selectedDay = new Date(tempDate.getFullYear(), tempDate.getMonth(), tempDate.getDate());
        if (recurrence === 'none') {
            if (selectedDay < today) {
                Alert.alert('Invalid Date', 'Please select a future date');
                return;
            }
            if (selectedDay.getTime() === today.getTime()) {
                const currentTime = tempDate.getTime();
                if (currentTime < now.getTime()) {
                    Alert.alert('Invalid Time', 'Please select a future time');
                    return;
                }
            }
        }
        setDate(tempDate);
        setShowDatePicker(false);
    };
    const handleDateCancel = () => {
        setTempDate(date);
        setShowDatePicker(false);
    };

    const handleTimeChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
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
    const handleTimeDone = () => {
        const now = new Date();
        const selectedTime = new Date(tempDate);
        const isToday = tempDate.getDate() === now.getDate() &&
            tempDate.getMonth() === now.getMonth() &&
            tempDate.getFullYear() === now.getFullYear();
        if (recurrence === 'none') {
            if (isToday && selectedTime.getTime() <= now.getTime()) {
                Alert.alert('Invalid Time', 'Please select a future time');
                return;
            }
        }
        setDate(tempDate);
        setShowTimePicker(false);
    };
    const handleTimeCancel = () => {
        setTempDate(date);
        setShowTimePicker(false);
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.white }]}>
            <Header title="Edit reminder" />
            <KeyboardAwareScrollView
                style={[styles.form,]}
                contentContainerStyle={{ flexGrow: 1 }}
                showsVerticalScrollIndicator={false}
                enableOnAndroid={true}
                enableAutomaticScroll={true}
                extraHeight={50}
                extraScrollHeight={50}
                keyboardOpeningTime={150}
                keyboardShouldPersistTaps="handled"
            >

                <View style={[styles.form, { backgroundColor: colors.background }]}>
                    <View style={styles.inputGroup}>
                        <Text style={[styles.label, { color: colors.text }]}>Label</Text>
                        <TextInput
                            style={[styles.input, {
                                backgroundColor: colors.surface,
                                color: colors.text,
                                borderColor: colors.border
                            }]}
                            value={title}
                            onChangeText={setTitle}
                            placeholder="Enter reminder label"
                            placeholderTextColor={colors.textSecondary}
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={[styles.label, { color: colors.text }]}>Description</Text>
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
                            placeholder="Enter reminder description"
                            placeholderTextColor={colors.textSecondary}
                            multiline
                            numberOfLines={3}
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={[styles.label, { color: colors.text }]}>Time</Text>
                        <TouchableOpacity
                            style={[styles.pickerButton, {
                                backgroundColor: colors.surface,
                                borderColor: colors.border
                            }]}
                            onPress={() => {
                                setPickerKey(Date.now());
                                setTempDate(new Date());
                                setHasPicked(false);
                                setShowTimePicker(true);
                            }}
                        >
                            <Text style={[styles.pickerButtonText, { color: colors.text }]}>{formatTime(date)}</Text>
                            <Feather name="chevron-down" size={20} color={colors.textSecondary} />
                        </TouchableOpacity>
                        {(() => {
                            const next = computeNextReminderDate(date.toISOString(), recurrence);
                            if (!next) return null;
                            const d = new Date(next);
                            return (
                                <Text style={{ marginTop: 6, color: colors.textSecondary, fontFamily: 'Poppins-Regular', fontSize: 12 }}>
                                    Next reminder: {format(d, 'EEE, MMM d, yyyy p')}
                                </Text>
                            );
                        })()}
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={[styles.label, { color: colors.text }]}>Date</Text>
                        <TouchableOpacity
                            style={[styles.pickerButton, {
                                backgroundColor: colors.surface,
                                borderColor: colors.border
                            }]}
                            onPress={() => {
                                setPickerKey(Date.now());
                                setTempDate(new Date());
                                setHasPicked(false);
                                setShowDatePicker(true);
                            }}
                        >
                            <Text style={[styles.pickerButtonText, { color: colors.text }]}>{formatDate(date)}</Text>
                            <Feather name="calendar" size={20} color={colors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={[styles.label, { color: colors.text }]}>Repeat</Text>
                        <TouchableOpacity
                            style={[styles.pickerButton, {
                                backgroundColor: colors.surface,
                                borderColor: colors.border
                            }]}
                            onPress={() => setShowRecurrencePicker(true)}
                        >
                            <Text style={[styles.pickerButtonText, { color: colors.text }]}>
                                {recurrence === 'none'
                                    ? 'Never'
                                    : (REPEAT_OPTIONS.find(o => o.value === recurrence)?.label || String(recurrence))}
                            </Text>
                            <Feather name="chevron-down" size={20} color={colors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.toggleGroup}>
                        <Text style={[styles.label, { color: colors.text }]}>Get alarms for this reminder</Text>
                        <Switch
                            value={enableNotifications}
                            onValueChange={setEnableNotifications}
                            trackColor={{ false: colors.border, true: colors.primary }}
                            thumbColor={colors.surface}
                        />
                    </View>
                </View>

                <TouchableOpacity
                    style={[
                        styles.saveButton,
                        !title && styles.saveButtonDisabled,
                        { backgroundColor: title ? colors.primary : colors.border }
                    ]}
                    onPress={handleSave}
                    disabled={!title}
                >
                    <Text style={[styles.saveButtonText, { color: colors.white }]}>Update Alarm</Text>
                </TouchableOpacity>

                {/* Date Picker */}
                {renderPickerModal(
                    showDatePicker,
                    handleDateCancel,
                    handleDateDone,
                    Platform.OS === 'ios' ? (
                        <DateTimePicker
                            key={pickerKey}
                            value={tempDate}
                            mode="date"
                            display="spinner"
                            minimumDate={new Date()}
                            onChange={handleDateChange}
                            style={styles.picker}
                            textColor={colors.staticBlack}
                        />
                    ) : showDatePicker && (
                        <DateTimePicker
                            key={pickerKey}
                            value={tempDate}
                            mode="date"
                            display="default"
                            minimumDate={new Date()}
                            onChange={(event, selectedDate) => {
                                if (selectedDate) {
                                    handleDateChange(event, selectedDate);
                                }
                                if (event.type === 'set') {
                                    handleDateDone();
                                } else if (event.type === 'dismissed') {
                                    handleDateCancel();
                                }
                            }}
                            textColor={colors.staticBlack}
                        />
                    )
                )}

                {/* Time Picker */}
                {(showTimePicker || Platform.OS === 'ios') && (
                    renderPickerModal(
                        showTimePicker,
                        handleTimeCancel,
                        handleTimeDone,
                        Platform.OS === 'ios' ? (
                            <DateTimePicker
                                key={pickerKey}
                                value={tempDate}
                                mode="time"
                                display="spinner"
                                onChange={handleTimeChange}
                                style={styles.picker}
                                textColor={colors.staticBlack}
                            />
                        ) : showTimePicker && (
                            <DateTimePicker
                                key={pickerKey}
                                value={tempDate}
                                mode="time"
                                display="default"
                                onChange={(event, selectedDate) => {
                                    if (selectedDate) {
                                        handleTimeChange(event, selectedDate);
                                    }
                                    if (event.type === 'set') {
                                        handleTimeDone();
                                    } else if (event.type === 'dismissed') {
                                        handleTimeCancel();
                                    }
                                }}
                                textColor={colors.staticBlack}
                            />
                        )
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
                                <Text style={[styles.modalTitle, { color: colors.text }]}>Select Repeat</Text>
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
                                        <Text style={[styles.repeatItemText, { color: colors.text }]}>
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
    label: {
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
        marginBottom: 8,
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