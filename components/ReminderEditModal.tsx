import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import Modal from 'react-native-modal';
import * as Animatable from 'react-native-animatable';
import { useReminders } from '@/context/RemindersContext';

interface Props {
    reminderId: string;
    onClose: () => void;
    onSave: () => void;
    isVisible: boolean;
    animationIn?: string;
    animationOut?: string;
}

export const EditReminderModal = ({ reminderId, onClose, isVisible, onSave, animationIn, animationOut }: Props) => {
    const { reminders, updateReminder } = useReminders();
    const reminder = reminders.find((r) => r.id === reminderId);

    const [label, setLabel] = useState(reminder?.label || '');
    const [time, setTime] = useState(new Date());
    const [showPicker, setShowPicker] = useState(false);

    useEffect(() => {
        if (reminder?.time) {
            const [hour, minute] = reminder.time
                .replace(/ AM| PM/, '')
                .split(':')
                .map(Number);
            const isPM = reminder.time.includes('PM');
            const correctedHour = isPM && hour < 12 ? hour + 12 : hour;
            const updatedTime = new Date();
            updatedTime.setHours(correctedHour, minute, 0, 0);
            setTime(updatedTime);
        }
    }, [reminder]);

    const handleTimeChange = (_: any, selected: Date | undefined) => {
        setShowPicker(Platform.OS === 'ios');
        if (selected) setTime(selected);
    };

    const formatTime = (date: Date): string => {
        let hours = date.getHours();
        const minutes = date.getMinutes();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12 || 12;
        const paddedMinutes = minutes.toString().padStart(2, '0');
        return `${hours}:${paddedMinutes} ${ampm}`;
    };

    const handleUpdate = () => {
        if (reminder) {
            updateReminder(reminder.id, { label, time: formatTime(new Date(time)) });
            onSave();
            onClose();
        }
    };

    if (!reminder) return null;

    return (
        <Modal isVisible={isVisible} onBackdropPress={onClose}
            animationIn="slideInUp"
            animationOut="slideOutDown"
            style={{ margin: 0, justifyContent: 'flex-end' }}

            backdropOpacity={0.5}
            backdropTransitionInTiming={300}
            backdropTransitionOutTiming={300}
            useNativeDriverForBackdrop={true}
            useNativeDriver={true}
            hideModalContentWhileAnimating={true}
            propagateSwipe={true}
            animationInTiming={300}
            animationOutTiming={300}
            onModalWillShow={() => {
                setLabel(reminder.label);
                const [hour, minute] = reminder.time
                    .replace(/ AM| PM/, '')
                    .split(':')
                    .map(Number);
                const isPM = reminder.time.includes('PM');
                const correctedHour = isPM && hour < 12 ? hour + 12 : hour;
                const updatedTime = new Date();
                updatedTime.setHours(correctedHour, minute, 0, 0);
                setTime(updatedTime);
            }
            }>
            <Animatable.View animation="fadeInUp" style={styles.modal}>
                <Text style={styles.title}>Edit Reminder</Text>

                <Text style={styles.label}>Label</Text>
                <TextInput
                    value={label}
                    onChangeText={setLabel}
                    style={styles.input}
                    placeholder="Reminder name"
                />

                <Text style={styles.label}>Time</Text>
                <TouchableOpacity onPress={() => setShowPicker(true)} style={styles.timeButton}>
                    <Text style={styles.timeText}>{formatTime(new Date(time))}</Text>
                </TouchableOpacity>

                {showPicker && (
                    <DateTimePicker
                        value={new Date(time)}
                        mode="time"
                        display="spinner"
                        onChange={handleTimeChange}
                    />
                )}

                <View style={styles.buttons}>
                    <TouchableOpacity onPress={onClose} style={[styles.button, styles.cancel]}>
                        <Text style={styles.buttonText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleUpdate} style={[styles.button, styles.save]}>
                        <Text style={styles.buttonText}>Save</Text>
                    </TouchableOpacity>
                </View>
            </Animatable.View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modal: {
        backgroundColor: 'white',
        padding: 24,
        borderRadius: 16,
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 16,
    },
    label: {
        fontWeight: '500',
        marginTop: 12,
    },
    input: {
        borderBottomWidth: 1,
        borderBottomColor: '#ccc',
        paddingVertical: 8,
        marginBottom: 16,
    },
    timeButton: {
        paddingVertical: 10,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 8,
    },
    timeText: {
        fontSize: 16,
        fontWeight: '500',
    },
    buttons: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        marginTop: 24,
        gap: 12,
    },
    button: {
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 8,
    },
    cancel: {
        backgroundColor: '#ccc',
    },
    save: {
        backgroundColor: '#3498db',
    },
    buttonText: {
        color: 'white',
        fontWeight: '600',
    },
});
