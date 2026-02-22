import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    Platform,
    KeyboardAvoidingView,
    TouchableWithoutFeedback,
    Keyboard,
    Dimensions,
    ScrollView,
} from 'react-native';
import Modal from 'react-native-modal';
import DateTimePickerModal from "react-native-modal-datetime-picker";
import { useReminderStore, Reminder } from '@/store/reminderStore';
import { X } from 'lucide-react-native';
import { RepeatFrequency } from '@notifee/react-native';
import { useTheme } from '@/context/ThemeContext';
import { scale, verticalScale, moderateScale } from 'react-native-size-matters';
import { formatTime } from '@/utils/format';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

type RecurrenceType = 'none' | RepeatFrequency;

interface EditReminderModalProps {
    visible: boolean;
    onClose: () => void;
    reminder: {
        id: string;
        title: string;
        date: string;
        recurrence: RecurrenceType;
        body?: string;
    };
    onSave: (updatedReminder: Reminder) => Promise<void>;
}

export const EditReminderModal = ({ visible, onClose, reminder, onSave }: EditReminderModalProps) => {
    const { theme } = useTheme();
    const { colors } = theme;
    const { updateReminder } = useReminderStore();
    const [title, setTitle] = useState(reminder.title);
    const [body, setBody] = useState(reminder.body || '');
    const [date, setDate] = useState(new Date(reminder.date));
    const [isDatePickerVisible, setDatePickerVisible] = useState(false);
    const [isTimePickerVisible, setTimePickerVisible] = useState(false);
    const [recurrence, setRecurrence] = useState<RecurrenceType>(reminder.recurrence);

    const handleSave = async () => {
        if (!title?.trim()) return;

        const reminderData: Partial<Reminder> = {
            id: reminder.id,
            title: title?.trim(),
            date: date.toISOString(),
            body: body || '',
            recurrence,
        };

        await onSave(reminderData as Reminder);
        onClose();
    };

    const showDatePicker = () => {
        setDatePickerVisible(true);
    };

    const showTimePicker = () => {
        setTimePickerVisible(true);
    };

    const hideDatePicker = () => {
        setDatePickerVisible(false);
    };

    const hideTimePicker = () => {
        setTimePickerVisible(false);
    };

    const handleDateConfirm = (selectedDate: Date) => {
        const now = new Date();
        const newDate = new Date(date);

        // If selected date is today, ensure time is in the future
        if (selectedDate.toDateString() === now.toDateString()) {
            if (newDate.getHours() < now.getHours() ||
                (newDate.getHours() === now.getHours() && newDate.getMinutes() <= now.getMinutes())) {
                // If time is in the past, set it to current time + 1 minute
                newDate.setHours(now.getHours());
                newDate.setMinutes(now.getMinutes() + 1);
            }
        }

        newDate.setFullYear(selectedDate.getFullYear());
        newDate.setMonth(selectedDate.getMonth());
        newDate.setDate(selectedDate.getDate());
        setDate(newDate);
        hideDatePicker();
    };

    const handleTimeConfirm = (selectedTime: Date) => {
        const now = new Date();
        const newDate = new Date(date);

        // If date is today, ensure time is in the future
        if (newDate.toDateString() === now.toDateString()) {
            if (selectedTime.getHours() < now.getHours() ||
                (selectedTime.getHours() === now.getHours() && selectedTime.getMinutes() <= now.getMinutes())) {
                // If time is in the past, set it to current time + 1 minute
                newDate.setHours(now.getHours());
                newDate.setMinutes(now.getMinutes() + 1);
            } else {
                newDate.setHours(selectedTime.getHours());
                newDate.setMinutes(selectedTime.getMinutes());
            }
        } else {
            newDate.setHours(selectedTime.getHours());
            newDate.setMinutes(selectedTime.getMinutes());
        }

        setDate(newDate);
        hideTimePicker();
    };

    return (
        <>{visible && (
            <Modal
                isVisible={visible}
                onBackdropPress={onClose}
                onBackButtonPress={onClose}
                animationIn="slideInUp"
                animationOut="slideOutDown"
                backdropTransitionInTiming={300}
                backdropTransitionOutTiming={300}
                useNativeDriver={true}
                hideModalContentWhileAnimating={true}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.overlay}
                >
                    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                        <View style={styles.container}>
                            <View style={styles.header}>
                                <Text style={styles.title}>Edit Reminder</Text>
                                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                                    <X size={24} color={colors.textPrimary} />
                                </TouchableOpacity>
                            </View>

                            <ScrollView style={styles.form}>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Enter reminder title"
                                    value={title}
                                    onChangeText={setTitle}
                                    placeholderTextColor={colors.textSecondary}
                                />

                                <TextInput
                                    style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
                                    placeholder="Enter reminder description (optional)"
                                    value={body}
                                    onChangeText={setBody}
                                    multiline
                                    placeholderTextColor={colors.textSecondary}
                                />

                                <View style={styles.dateTimeContainer}>
                                    <TouchableOpacity
                                        style={[styles.dateTimeButton, { flex: 1, marginRight: scale(8) }]}
                                        onPress={showDatePicker}
                                    >
                                        <Text style={styles.dateTimeText}>
                                            {date.toLocaleDateString()}
                                        </Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[styles.dateTimeButton, { flex: 1, marginLeft: scale(8) }]}
                                        onPress={showTimePicker}
                                    >
                                        <Text style={styles.dateTimeText}>
                                            {formatTime(date)}
                                        </Text>
                                    </TouchableOpacity>
                                </View>

                                <DateTimePickerModal
                                    isVisible={isDatePickerVisible}
                                    mode="date"
                                    onConfirm={handleDateConfirm}
                                    onCancel={hideDatePicker}
                                    date={date}
                                    minimumDate={new Date()}
                                />

                                <DateTimePickerModal
                                    isVisible={isTimePickerVisible}
                                    mode="time"
                                    onConfirm={handleTimeConfirm}
                                    onCancel={hideTimePicker}
                                    date={date}
                                    minimumDate={date.toDateString() === new Date().toDateString() ? new Date() : undefined}
                                />

                                <View style={styles.recurrenceContainer}>
                                    <Text style={styles.recurrenceTitle}>Repeat</Text>
                                    <View style={styles.recurrenceOptions}>
                                        <TouchableOpacity
                                            style={[
                                                styles.recurrenceButton,
                                                recurrence === 'none' && styles.recurrenceButtonSelected,
                                            ]}
                                            onPress={() => setRecurrence('none')}
                                        >
                                            <Text
                                                style={[
                                                    styles.recurrenceButtonText,
                                                    recurrence === 'none' && styles.recurrenceButtonTextSelected,
                                                ]}
                                            >
                                                Never
                                            </Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[
                                                styles.recurrenceButton,
                                                recurrence === RepeatFrequency.DAILY && styles.recurrenceButtonSelected,
                                            ]}
                                            onPress={() => setRecurrence(RepeatFrequency.DAILY)}
                                        >
                                            <Text
                                                style={[
                                                    styles.recurrenceButtonText,
                                                    recurrence === RepeatFrequency.DAILY && styles.recurrenceButtonTextSelected,
                                                ]}
                                            >
                                                Daily
                                            </Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[
                                                styles.recurrenceButton,
                                                recurrence === RepeatFrequency.WEEKLY && styles.recurrenceButtonSelected,
                                            ]}
                                            onPress={() => setRecurrence(RepeatFrequency.WEEKLY)}
                                        >
                                            <Text
                                                style={[
                                                    styles.recurrenceButtonText,
                                                    recurrence === RepeatFrequency.WEEKLY && styles.recurrenceButtonTextSelected,
                                                ]}
                                            >
                                                Weekly
                                            </Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[
                                                styles.recurrenceButton,
                                                recurrence === RepeatFrequency.HOURLY && styles.recurrenceButtonSelected,
                                            ]}
                                            onPress={() => setRecurrence(RepeatFrequency.HOURLY)}
                                        >
                                            <Text
                                                style={[
                                                    styles.recurrenceButtonText,
                                                    recurrence === RepeatFrequency.HOURLY && styles.recurrenceButtonTextSelected,
                                                ]}
                                            >
                                                Hourly
                                            </Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </ScrollView>

                            <TouchableOpacity
                                style={[styles.saveButton, date <= new Date() && styles.saveButtonDisabled]}
                                onPress={handleSave}
                                disabled={!title?.trim() || date <= new Date()}
                            >
                                <Text style={[styles.saveButtonText, date <= new Date() && styles.saveButtonTextDisabled]}>
                                    Update Reminder
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </TouchableWithoutFeedback>
                </KeyboardAvoidingView>
            </Modal>
        )}
        </>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    container: {
        backgroundColor: 'white',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: scale(24),
        maxHeight: SCREEN_HEIGHT * 0.8,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: verticalScale(16),
    },
    title: {
        fontSize: moderateScale(18),
        fontFamily: Platform.OS === 'ios' ? 'Poppins-SemiBold' : 'Poppins-SemiBold',
        color: '#333',
    },
    closeButton: {
        padding: scale(4),
    },
    form: {
        maxHeight: SCREEN_HEIGHT * 0.6,
    },
    input: {
        borderWidth: 1,
        borderColor: '#E8F2FE',
        borderRadius: scale(12),
        padding: scale(12),
        marginBottom: verticalScale(16),
        fontSize: moderateScale(14),
        fontFamily: Platform.OS === 'ios' ? 'Poppins' : 'Poppins',
    },
    dateTimeContainer: {
        flexDirection: 'row',
        marginBottom: verticalScale(16),
    },
    dateTimeButton: {
        borderWidth: 1,
        borderColor: '#E8F2FE',
        borderRadius: scale(12),
        padding: scale(12),
    },
    dateTimeText: {
        fontSize: moderateScale(14),
        fontFamily: Platform.OS === 'ios' ? 'Poppins' : 'Poppins',
        color: '#333',
        textAlign: 'center',
    },
    recurrenceContainer: {
        marginBottom: verticalScale(16),
    },
    recurrenceTitle: {
        fontSize: moderateScale(14),
        fontFamily: Platform.OS === 'ios' ? 'Poppins-SemiBold' : 'Poppins-SemiBold',
        color: '#333',
        marginBottom: verticalScale(8),
    },
    recurrenceOptions: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: scale(8),
    },
    recurrenceButton: {
        paddingVertical: verticalScale(8),
        paddingHorizontal: scale(16),
        borderRadius: scale(20),
        backgroundColor: '#F8F9FA',
        borderWidth: 1,
        borderColor: '#E8F2FE',
    },
    recurrenceButtonSelected: {
        backgroundColor: '#E8F2FE',
        borderColor: '#4285FA',
    },
    recurrenceButtonText: {
        fontSize: moderateScale(12),
        fontFamily: Platform.OS === 'ios' ? 'Poppins' : 'Poppins',
        color: '#666',
    },
    recurrenceButtonTextSelected: {
        color: '#4285FA',
        fontFamily: Platform.OS === 'ios' ? 'Poppins-SemiBold' : 'Poppins-SemiBold',
    },
    saveButton: {
        backgroundColor: '#4285FA',
        borderRadius: scale(12),
        padding: scale(12),
        alignItems: 'center',
        marginTop: verticalScale(16),
    },
    saveButtonDisabled: {
        backgroundColor: '#E8F2FE',
        opacity: 0.7,
    },
    saveButtonText: {
        color: 'white',
        fontSize: moderateScale(14),
        fontFamily: Platform.OS === 'ios' ? 'Poppins-SemiBold' : 'Poppins-SemiBold',
    },
    saveButtonTextDisabled: {
        color: '#666',
    },
}); 