import React, { useEffect, useState, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    SafeAreaView,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Platform,
    Linking,
    Modal,
    Pressable,
    ActivityIndicator
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import Header from '@/components/ui/header';
import CountryPicker, { Country, CountryCode } from 'react-native-country-picker-modal';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { Calendar } from 'react-native-calendars';
import { useBookExpertSession } from '@/hooks/useBookExpertSession';
import { useExpertDetails } from '@/hooks/useExpertDetails';
import { Alert } from 'react-native';

export default function BookSessionScreen() {
    const router = useRouter();
    const { theme } = useTheme();
    const colors = theme.colors;

    const [selectedTopic, setSelectedTopic] = useState('');
    const [showTopicPicker, setShowTopicPicker] = useState(false);
    const [additionalTopics, setAdditionalTopics] = useState('');
    const [contactMethod, setContactMethod] = useState<'email' | 'whatsapp'>('email');
    const [email, setEmail] = useState('');
    const [countryCode, setCountryCode] = useState<CountryCode>('NG');
    const [countryCallingCode, setCountryCallingCode] = useState('234');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [showCountryPicker, setShowCountryPicker] = useState(false);
    const [numberOfSessions, setNumberOfSessions] = useState('1');
    const [Topics, setTopics] = useState<string[]>([]);
    const { expert, id } = useLocalSearchParams();
    const expertData = JSON.parse(expert as string);

    // Use the expert details hook to fetch fresh expert data
    const { expert: fetchedExpert, isLoading: expertLoading } = useExpertDetails({
        expertId: expertData?.id as string,
        autoFetch: !!(expertData?.id && expertData?.id !== 'undefined')
    });

    useEffect(() => {
        if (expertData.topics && expertData.topics.length > 0) {
            setTopics(expertData.topics);
        }
    }, [expertData.topics?.length]); // Only depend on the length, not the array itself
    const [selectedDate, setSelectedDate] = useState('');
    const [selectedTime, setSelectedTime] = useState('');
    const [showCalendar, setShowCalendar] = useState(false);

    // Use the booking hook
    const { bookSession, isLoading, error, success, resetState } = useBookExpertSession();
    // Use fetched expert data if available, otherwise fall back to route params
    const currentExpert = fetchedExpert;

    // Group availableSlots by date
    const availableSlots = currentExpert?.availableSlots || [];
    const slotsByDate = availableSlots.reduce((acc: Record<string, string[]>, slot: string) => {
        const [date] = slot.split('T');
        if (!acc[date]) acc[date] = [];
        acc[date].push(slot);
        return acc;
    }, {} as Record<string, string[]>);

    // Set minDate and maxDate to the range of available slots
    const slotDates = Object.keys(slotsByDate).sort();
    const today = new Date();
    const minDate = slotDates.length > 0 ? slotDates[0] : today.toISOString().split('T')[0];
    const maxDate = slotDates.length > 0 ? slotDates[slotDates.length - 1] : undefined;

    // Mark available dates on the calendar and disable others
    const markedDates = Object.keys(slotsByDate).reduce((acc: Record<string, any>, date: string) => {
        acc[date] = {
            marked: true,
            selected: selectedDate === date,
            disabled: false,
            dotColor: colors.primary
        };
        return acc;
    }, {} as Record<string, any>);

    // Add all dates in the range to markedDates with disabled state for unavailable dates
    if (slotDates.length > 0) {
        const startDate = new Date(slotDates[0]);
        const endDate = new Date(slotDates[slotDates.length - 1]);

        for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
            const dateString = d.toISOString().split('T')[0];
            if (!markedDates[dateString]) {
                markedDates[dateString] = {
                    disabled: true,
                    // Use custom styling for disabled dates
                    customStyles: {
                        text: {
                            color: colors.textSecondary,
                            opacity: 0.4
                        }
                    }
                };
            }
        }
    }

    // Show only time slots for selected date
    const timeSlotsForSelectedDate = selectedDate ? (slotsByDate[selectedDate] || []) : [];

    const formatTime = (isoString: string) => {
        const date = new Date(isoString);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    // Example hardcoded time slots
    const timeSlots = [
        '09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:00 PM'
    ];

    const handleBookSession = async () => {
        // Validate that user has either selected a topic or entered additional topics
        if (!selectedTopic && !additionalTopics.trim()) {
            alert('Please either select a topic or enter additional topics');
            return;
        }
        // Email validation
        if (contactMethod === 'email') {
            if (!email) {
                alert('Please enter your email address');
                return;
            }
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                alert('Please enter a valid email address');
                return;
            }
        }
        // Phone validation
        if (contactMethod === 'whatsapp') {
            if (!phoneNumber) {
                alert('Please enter your phone number');
                return;
            }
            const phoneRegex = /^[0-9]{7,15}$/;
            if (!phoneRegex.test(phoneNumber)) {
                alert('Please enter a valid phone number (7-15 digits, numbers only)');
                return;
            }
        }
        // Calendar validation
        if (!selectedDate) {
            alert('Please select a date');
            return;
        }
        if (!selectedTime) {
            alert('Please select a time slot');
            return;
        }

        // Prepare booking data
        const bookingData = {
            expertId: parseInt(currentExpert?.id || '0'),
            expertName: currentExpert?.name || '',
            expertImage: currentExpert?.image || '',
            expertFee: currentExpert?.fee || 0,
            topic: selectedTopic || (additionalTopics.trim() ? additionalTopics.trim() : 'Custom Topic'),
            additionalTopics: additionalTopics || '',
            contactMethod: contactMethod,
            email: contactMethod === 'email' ? email : '',
            phone: contactMethod === 'whatsapp' ? `+${countryCallingCode}${phoneNumber}` : '',
            numberOfSessions: parseInt(numberOfSessions),
            bookingDate: selectedTime ? selectedTime : ''
        };
        // Navigate to review page with booking data
        const reviewData = {
            ...bookingData,
            expertName: currentExpert?.name || '',
            amountPerSession: currentExpert?.fee || 15000 // Use expert fee if available
        };

        router.push({
            pathname: '/(pages)/(experts)/review-booking' as any,
            params: {
                bookingData: JSON.stringify(reviewData)
            }
        });
    };

    const onSelectCountry = (country: Country) => {
        setCountryCode(country.cca2);
        setCountryCallingCode(country.callingCode[0]);
        setShowCountryPicker(false);
    };

    const renderPickerModal = (
        visible: boolean,
        onClose: () => void,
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
                        onPress={onClose}
                    >
                        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
                            <View style={styles.modalHeader}>
                                <TouchableOpacity onPress={onClose}>
                                    <Text style={[styles.modalCancelButton, { color: colors.primary }]}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity onPress={onClose}>
                                    <Text style={[styles.modalDoneButton, { color: colors.primary }]}>Done</Text>
                                </TouchableOpacity>
                            </View>
                            {children}
                        </View>
                    </Pressable>
                </Modal>
            );
        }
        // For Android, only render when visible
        return visible ? children : null;
    };

    // Show loading state while fetching expert details
    if (expertLoading && !currentExpert) {
        return (
            <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
                <Header
                    title="Book a session"
                    showBackButton
                    onBackPress={() => router.back()}
                />
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={colors.primary} />
                    <Text style={[styles.loadingText, { color: colors.textSecondary, marginTop: 16 }]}>
                        Loading expert details...
                    </Text>
                </View>
            </SafeAreaView>
        );
    }

    // Guard against missing expert data
    if (!expertData?.id || expertData?.id === 'undefined') {
        return (
            <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
                <Header
                    title="Book a session"
                    showBackButton
                    onBackPress={() => router.back()}
                />
                <View style={styles.loadingContainer}>
                    <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                        No expert selected. Please go back and select an expert.
                    </Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <Header
                title="Book a session"
                showBackButton
                onBackPress={() => router.back()}
            />

            <KeyboardAwareScrollView
                style={styles.content}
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
                <View style={styles.section}>
                    <Text style={[styles.title, { color: colors.text }]}>Speak to an Expert</Text>
                    <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                        1-on-1 Guidance for Lasting Results
                    </Text>
                </View>

                <View style={[styles.formCard, { backgroundColor: colors.surface }]}>
                    {/* Topic Selection */}
                    <View style={styles.formGroup}>
                        <Text style={[styles.label, { color: colors.text }]}>Topic</Text>
                        <Text style={[styles.optional, { color: colors.textSecondary }]}>(Optional - Select from list or enter custom topic below)</Text>
                        <TouchableOpacity
                            style={[styles.pickerButton, { backgroundColor: colors.background, borderColor: colors.border }]}
                            onPress={() => setShowTopicPicker(true)}
                        >
                            <Text style={[styles.pickerButtonText, { color: selectedTopic ? colors.text : colors.textSecondary }]}>
                                {selectedTopic || 'Select a topic (optional)'}
                            </Text>
                            <Feather name="chevron-down" size={20} color={colors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    {/* Additional Topics */}
                    <View style={styles.formGroup}>
                        <Text style={[styles.label, { color: colors.text }]}>Additional Topics</Text>
                        <Text style={[styles.optional, { color: colors.textSecondary }]}>(Optional - Enter custom topics or complaints)</Text>
                        <TextInput
                            style={[styles.input, {
                                backgroundColor: colors.background,
                                color: colors.text,
                                borderColor: colors.border,
                                textAlignVertical: 'top'
                            }]}
                            value={additionalTopics}
                            onChangeText={setAdditionalTopics}
                            placeholder="Enter any topics, complaints, or questions not in the list above. Maximum 20 characters."
                            placeholderTextColor={colors.textSecondary}
                            multiline
                            numberOfLines={3}
                            maxLength={20}
                        />
                    </View>

                    {/* Contact Method */}
                    <View style={styles.formGroup}>
                        <Text style={[styles.label, { color: colors.text }]}>Contact Method</Text>
                        <View style={styles.contactMethodContainer}>
                            <TouchableOpacity
                                style={[
                                    styles.contactMethodButton,
                                    {
                                        backgroundColor: contactMethod === 'email' ? colors.primary : colors.background,
                                        borderColor: colors.border
                                    }
                                ]}
                                onPress={() => setContactMethod('email')}
                            >
                                <Feather
                                    name="mail"
                                    size={20}
                                    color={contactMethod === 'email' ? colors.white : colors.textSecondary}
                                />
                                <Text
                                    style={[
                                        styles.contactMethodText,
                                        { color: contactMethod === 'email' ? colors.white : colors.text }
                                    ]}
                                >
                                    Email
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[
                                    styles.contactMethodButton,
                                    {
                                        backgroundColor: contactMethod === 'whatsapp' ? colors.primary : colors.background,
                                        borderColor: colors.border
                                    }
                                ]}
                                onPress={() => setContactMethod('whatsapp')}
                            >
                                <Feather
                                    name="message-circle"
                                    size={20}
                                    color={contactMethod === 'whatsapp' ? colors.white : colors.textSecondary}
                                />
                                <Text
                                    style={[
                                        styles.contactMethodText,
                                        { color: contactMethod === 'whatsapp' ? colors.white : colors.text }
                                    ]}
                                >
                                    Whatsapp
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Email/Phone Input */}
                    {contactMethod === 'email' ? (
                        <View style={styles.formGroup}>
                            <Text style={[styles.label, { color: colors.text }]}>Email address</Text>
                            <TextInput
                                style={[styles.input, {
                                    backgroundColor: colors.background,
                                    color: colors.text,
                                    borderColor: colors.border
                                }]}
                                value={email}
                                onChangeText={setEmail}
                                placeholder="Enter your email address"
                                placeholderTextColor={colors.textSecondary}
                                keyboardType="email-address"
                                autoCapitalize="none"
                            />
                        </View>
                    ) : (
                        <View style={styles.formGroup}>
                            <Text style={[styles.label, { color: colors.text }]}>Phone Number</Text>
                            <View style={[styles.phoneInputContainer, { backgroundColor: colors.background }]}>
                                <TouchableOpacity
                                    style={[styles.countryPicker, { borderRightColor: colors.border }]}
                                    onPress={() => setShowCountryPicker(true)}
                                >
                                    <CountryPicker
                                        countryCode={countryCode}
                                        withFilter
                                        withFlag
                                        withCallingCode
                                        withCountryNameButton={false}
                                        onSelect={onSelectCountry}
                                        visible={showCountryPicker}
                                        onClose={() => setShowCountryPicker(false)}
                                    />
                                    <Text style={[styles.countryCode, { color: colors.text }]}>
                                        +{countryCallingCode}
                                    </Text>
                                    <Feather name="chevron-down" size={20} color={colors.textSecondary} />
                                </TouchableOpacity>
                                <TextInput
                                    style={[styles.phoneInput, { color: colors.text }]}
                                    value={phoneNumber}
                                    onChangeText={setPhoneNumber}
                                    placeholder="Enter phone number"
                                    placeholderTextColor={colors.textSecondary}
                                    keyboardType="phone-pad"
                                />
                            </View>
                        </View>
                    )}

                    {/* Calendar and Time Slot Picker UI */}
                    <View style={{ marginVertical: 24 }}>
                        <Text style={{ fontSize: 16, fontWeight: 'bold', marginBottom: 8, color: colors.text }}>Select Date</Text>
                        <TouchableOpacity
                            style={{
                                borderWidth: 1,
                                borderColor: colors.border,
                                borderRadius: 8,
                                padding: 12,
                                marginBottom: 12
                            }}
                            onPress={() => setShowCalendar(true)}
                        >
                            <Text style={{ color: colors.text }}>{selectedDate || 'Choose a date'}</Text>
                        </TouchableOpacity>
                        {showCalendar && (
                            <Calendar
                                onDayPress={(day) => {
                                    if (!slotsByDate[day.dateString]) {
                                        // Show tooltip for unavailable dates
                                        Alert.alert(
                                            'Date Unavailable',
                                            'This date is not available for booking. Please select an available date.',
                                            [{ text: 'OK' }]
                                        );
                                        return;
                                    }
                                    setSelectedDate(day.dateString);
                                    setShowCalendar(false);
                                    setSelectedTime(''); // reset time when date changes
                                }}
                                markedDates={markedDates}
                                minDate={minDate}
                                maxDate={maxDate}
                                theme={{
                                    backgroundColor: colors.surface,
                                    calendarBackground: colors.surface,
                                    selectedDayBackgroundColor: colors.primary,
                                    selectedDayTextColor: colors.white,
                                    todayTextColor: colors.primary,
                                    dayTextColor: colors.text,
                                    textDisabledColor: colors.textSecondary,
                                    textSectionTitleColor: colors.textSecondary,
                                    monthTextColor: colors.text,
                                    arrowColor: colors.primary,
                                    indicatorColor: colors.primary,
                                }}
                            />
                        )}
                        {selectedDate ? (
                            timeSlotsForSelectedDate.length > 0 ? (
                                <>
                                    <Text style={{ fontSize: 16, fontWeight: 'bold', marginVertical: 8, color: colors.text }}>Select Time Slot</Text>
                                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                                        {timeSlotsForSelectedDate.map((slot: string) => (
                                            <TouchableOpacity
                                                key={slot}
                                                style={{
                                                    padding: 10,
                                                    borderRadius: 8,
                                                    borderWidth: 1,
                                                    borderColor: selectedTime === slot ? colors.primary : colors.border,
                                                    backgroundColor: selectedTime === slot ? colors.primary : colors.background,
                                                    margin: 4
                                                }}
                                                onPress={() => setSelectedTime(slot)}
                                            >
                                                <Text style={{ color: selectedTime === slot ? colors.white : colors.text }}>{formatTime(slot)}</Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </>
                            ) : (
                                <Text style={{ marginVertical: 16, color: colors.textSecondary }}>No sessions available for this day.</Text>
                            )
                        ) : null}
                    </View>

                    {/* Calendar Link */}
                    {/* <View style={styles.formGroup}>
                        <Text style={[styles.calendarText, { color: colors.text }]}>
                            Click the link to view available days/time your Expert is open for sessions.{' '}
                            <Text style={[styles.calendarLink, { color: colors.primary }]} onPress={() => Linking.openURL('#')}>
                                Click here
                            </Text>
                        </Text>
                    </View> */}

                    {/* Number of Sessions */}
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
                        <Text style={[styles.label, { color: colors.text }]}>Amount Per Session</Text>
                        <Text style={[styles.label, { color: colors.text }]}> ₦{expertData.fee.toLocaleString()}</Text>
                    </View>
                    <View style={styles.formGroup}>
                        <Text style={[styles.label, { color: colors.text }]}>Number of Session</Text>
                        <TextInput
                            style={[styles.input, {
                                backgroundColor: colors.background,
                                color: colors.text,
                                borderColor: colors.border
                            }]}
                            value={numberOfSessions}
                            onChangeText={setNumberOfSessions}
                            keyboardType="number-pad"
                        />
                    </View>
                </View>
            </KeyboardAwareScrollView>

            {/* Topic Picker Modal */}
            <Modal
                visible={showTopicPicker}
                transparent
                animationType="slide"
            >
                <Pressable
                    style={[styles.modalOverlay, { backgroundColor: 'rgba(0, 0, 0, 0.5)' }]}
                    onPress={() => setShowTopicPicker(false)}
                >
                    <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
                        <View style={styles.modalHeader}>
                            <TouchableOpacity onPress={() => setShowTopicPicker(false)}>
                                <Text style={[styles.modalCancelButton, { color: colors.primary }]}>Cancel</Text>
                            </TouchableOpacity>
                            <Text style={[styles.modalTitle, { color: colors.text }]}>Select Topic</Text>
                            <TouchableOpacity onPress={() => setShowTopicPicker(false)}>
                                <Text style={[styles.modalDoneButton, { color: colors.primary }]}>Done</Text>
                            </TouchableOpacity>
                        </View>
                        <ScrollView style={styles.topicList}>
                            <TouchableOpacity
                                style={[styles.topicItem, { borderBottomColor: colors.border }]}
                                onPress={() => {
                                    setSelectedTopic('');
                                    setShowTopicPicker(false);
                                }}
                            >
                                <Text style={[styles.topicItemText, { color: colors.textSecondary }]}>
                                    Select a topic
                                </Text>
                            </TouchableOpacity>
                            {Topics.map((topic) => (
                                <TouchableOpacity
                                    key={topic}
                                    style={[styles.topicItem, { borderBottomColor: colors.border }]}
                                    onPress={() => {
                                        setSelectedTopic(topic);
                                        setShowTopicPicker(false);
                                    }}
                                >
                                    <Text style={[styles.topicItemText, { color: colors.text }]}>
                                        {topic}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </Pressable>
            </Modal>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={[
                        styles.bookButton,
                        {
                            backgroundColor: isLoading ? colors.border : colors.primary
                        }
                    ]}
                    onPress={handleBookSession}
                    disabled={isLoading}
                >
                    <Text style={[styles.bookButtonText, { color: colors.white }]}>
                        {isLoading ? 'Booking...' : 'Book Session'}
                    </Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        flex: 1,
        padding: 16,
    },
    section: {
        marginBottom: 24,
    },
    title: {
        fontSize: 24,
        fontFamily: 'Poppins-SemiBold',
        marginBottom: 4,
    },
    subtitle: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
    },
    formCard: {
        borderRadius: 12,
        padding: 16,
    },
    formGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
        marginBottom: 8,
    },
    optional: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        marginBottom: 8,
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
    input: {
        height: 48,
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 12,
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
    },
    contactMethodContainer: {
        flexDirection: 'row',
        gap: 12,
    },
    contactMethodButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: 48,
        borderRadius: 8,
        borderWidth: 1,
        gap: 8,
    },
    contactMethodText: {
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
    },
    phoneInputContainer: {
        flexDirection: 'row',
        height: 48,
        borderRadius: 8,
        borderWidth: 1,
        overflow: 'hidden',
    },
    countryPicker: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        borderRightWidth: 1,
        gap: 4,
    },
    countryCode: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
    },
    phoneInput: {
        flex: 1,
        paddingHorizontal: 12,
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
    },
    calendarText: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        lineHeight: 20,
    },
    calendarLink: {
        fontFamily: 'Poppins-Medium',
    },
    footer: {
        padding: 16,
        paddingBottom: Platform.OS === 'ios' ? 34 : 16,
    },
    bookButton: {
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    bookButtonText: {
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
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    loadingText: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
        textAlign: 'center',
    },
    picker: {
        height: 216,
    },
    modalTitle: {
        fontSize: 18,
        fontFamily: 'Poppins-SemiBold',
    },
    topicList: {
        maxHeight: 300,
    },
    topicItem: {
        paddingVertical: 16,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
    },
    topicItemText: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
    },
}); 