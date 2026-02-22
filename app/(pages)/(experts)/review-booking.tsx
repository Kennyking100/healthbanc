import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    SafeAreaView,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Platform,
    Alert
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { Feather } from '@expo/vector-icons';
import Header from '@/components/ui/header';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useBookExpertSession } from '@/hooks/useBookExpertSession';
import { useExpertPayment } from '@/hooks/useExpertPayment';
import { useWalletBalance } from '@/hooks/useWallet';
import { PaystackModal } from '@/components/PaystackModal';
import { useUserDataStore } from '@/store/userDataStore';
import { useExpertPaymentCallbackHook, useExpertPayWithWalletHook, useGetChargesHook } from '@/hooks/usePayment';
import Loader from '@/components/Loader';
import VerificationCodeModal from '@/app/components/VerificationCodeModal';

interface BookingData {
    expertId: number;
    expertName: string;
    expertImage?: string;
    expertFee: number;
    topic: string;
    additionalTopics: string;
    contactMethod: 'email' | 'whatsapp';
    email: string;
    phone: string;
    numberOfSessions: number;
    bookingDate: string;
    amountPerSession: number;
}

type PaymentMethod = 'wallet' | 'card' | 'transfer';

export default function ReviewBookingScreen() {
    const router = useRouter();
    const { theme } = useTheme();
    const colors = theme.colors;
    const params = useLocalSearchParams();

    // Parse booking data from params
    const bookingData: BookingData = JSON.parse(params.bookingData as string);

    const [note, setNote] = useState('');
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod>('wallet');
    const [showPaystack, setShowPaystack] = useState(false);
    const [paystackReference, setPaystackReference] = useState('');
    const [transactionId, setTransactionId] = useState<string | number>('');
    const [amount, setAmount] = useState(0);
    const { bookSession, isLoading: bookingLoading, error: bookingError } = useBookExpertSession();
    const { initializePayment, isLoading: paymentLoading, error: paymentError, success: paymentSuccess } = useExpertPayment();
    const { data: walletData, isLoading: walletLoading, error: walletError } = useWalletBalance();
    const { mutate: paymentCallback, isPending: isPaymentCallbackPending } = useExpertPaymentCallbackHook();
    const { mutate: payWithWallet, isPending: isPayingWithWallet } = useExpertPayWithWalletHook();
    const profile = useUserDataStore(state => state.profile);
    const [showOtpModal, setShowOtpModal] = useState(false);
    const [pendingTransactionId, setPendingTransactionId] = useState<number | string | null>(null);
    const walletBalance = walletData?.balance || 0;
    const totalAmount = bookingData.expertFee * bookingData.numberOfSessions;

    // Payment charges
    const { mutateAsync: getCharges, isPending: isChargesLoading } = useGetChargesHook();
    const [paymentCharge, setPaymentCharge] = useState<number>(0);
    const [chargesError, setChargesError] = useState<string | null>(null);

    // Grand total (includes charges only for wallet payments)
    const grandTotal = selectedPaymentMethod === 'wallet' ? totalAmount + (isChargesLoading ? 0 : paymentCharge) : totalAmount;
    const remainingAmount = walletBalance - grandTotal;
    const isWalletSufficient = selectedPaymentMethod === 'wallet' ? walletBalance >= grandTotal : walletBalance >= totalAmount;

    useEffect(() => {
        const fetchCharges = async () => {
            // Only fetch charges for wallet payments
            if (selectedPaymentMethod !== 'wallet') {
                setPaymentCharge(0);
                setChargesError(null);
                return;
            }

            try {
                setChargesError(null);
                const res = await getCharges({ type: 1, transactionId: 0, expertTransactionId: 0 });
                setPaymentCharge(res?.data?.charge || 0);
            } catch (e: any) {
                setPaymentCharge(0);
                setChargesError(e?.response?.data?.description || e?.message || 'Failed to fetch charges');
            }
        };
        fetchCharges();
    }, [selectedPaymentMethod]);

    const navigateToConfirmation = () => {
        try {
            const sessionPayload = {
                topic: bookingData.topic,
                time: formatTime(bookingData.bookingDate),
                contactMethod: bookingData.contactMethod === 'email' ? 'Email' : 'WhatsApp',
                date: formatDate(bookingData.bookingDate),
                email: bookingData.email,
                phone: bookingData.phone,
                numberOfSessions: bookingData.numberOfSessions,
                amountPerSession: bookingData.amountPerSession || bookingData.expertFee,
                expertName: bookingData.expertName,
                expertImage: bookingData.expertImage || undefined,
            };
            const params = { sessionData: JSON.stringify(sessionPayload) } as any;
            router.push({ pathname: '/(pages)/(experts)/session-confirmed' as any, params });
        } catch (e) {
            // Fallback
            router.push('/(pages)/(experts)/session-confirmed' as any);
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    const formatTime = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    };

    // New: Handle OTP verification then initialize payment
    const handleOtpVerify = async (code: string) => {
        try {
            if (!pendingTransactionId) return;

            // Initialize payment with OTP for both payment types
            const paymentPayload = {
                expertBookingId: Number(pendingTransactionId),
                note: note || 'Payment for expert consultation',
                otp: code,
                paymentType: selectedPaymentMethod === 'wallet' ? 1 : 0,
            };

            const paymentResult = await initializePayment(paymentPayload);
            console.log('Payment result:....................', paymentResult);

            if (paymentResult.success) {
                const ref = paymentResult.data?.reference;
                const txnId = paymentResult.data?.transactionId || '';
                const amt = paymentResult.data?.amount || totalAmount * 100;

                setTransactionId(txnId);
                setPaystackReference(ref || '');
                setAmount(amt);

                console.log('Ref:....................', ref);
                console.log('Txn ID:....................', txnId);
                console.log('Amount:....................', amt);

                // If wallet, consider complete. If card, open Paystack to complete charge
                if (selectedPaymentMethod === 'wallet') {
                    if (ref) {
                        payWithWallet(
                            { reference: ref },
                            {
                                onSuccess: () => {
                                    setShowOtpModal(false);
                                    navigateToConfirmation();
                                },
                                onError: (error: any) => {
                                    console.log('Wallet payment error:....................', error);
                                    Alert.alert(
                                        'Wallet Payment Error',
                                        error?.data?.description || 'Failed to complete wallet payment.',
                                        [{ text: 'OK' }]
                                    );
                                }
                            }
                        );
                    } else {
                        Alert.alert('Payment Error', 'Missing reference for wallet payment.');
                    }
                } else {
                    if (ref) {
                        setShowOtpModal(false);
                        setShowPaystack(true);
                    } else {
                        Alert.alert(
                            'Payment Error',
                            'Failed to initialize card payment. Please try again.',
                            [{ text: 'OK' }]
                        );
                    }
                }
            } else {
                Alert.alert('Payment Initialization Failed', paymentResult.message);
            }
        } catch (error) {
            console.error('Error verifying OTP / initializing payment:', error);
            Alert.alert('Payment', 'Failed to verify code. Please try again.');
        }
    };

    const handleConfirmBooking = async () => {
        try {
            // Step 1: Book the session
            const bookingPayload = {
                expertId: bookingData.expertId,
                topic: bookingData.topic,
                additionalTopics: bookingData.additionalTopics,
                contactMethod: bookingData.contactMethod,
                email: bookingData.email,
                phone: bookingData.phone,
                numberOfSessions: bookingData.numberOfSessions,
                bookingDate: bookingData.bookingDate,
            };

            const bookingResult = await bookSession(bookingPayload as any);

            if (bookingResult.success) {
                // After booking, show OTP for both payment types
                if (!bookingResult.data?.bookingId) {
                    throw new Error('Booking ID not received from server');
                }
                setPendingTransactionId(bookingResult.data.bookingId);
                setShowOtpModal(true);
            } else {
                // Booking failed
                Alert.alert('Booking Failed', bookingResult.message);
            }
        } catch (error) {
            console.error('Error in booking flow:', error);
            Alert.alert('Booking', 'Failed to confirm booking. Please try again.');
        }
    };

    const renderPaymentMethod = (method: PaymentMethod, title: string, icon: string, disabled: boolean = false) => (
        <TouchableOpacity
            style={[
                styles.paymentMethodButton,
                {
                    backgroundColor: selectedPaymentMethod === method ? colors.primary : colors.background,
                    borderColor: selectedPaymentMethod === method ? colors.primary : colors.border,
                    opacity: disabled ? 0.5 : 1
                }
            ]}
            onPress={() => !disabled && setSelectedPaymentMethod(method)}
            disabled={disabled}
        >
            <Feather
                name={icon as any}
                size={20}
                color={selectedPaymentMethod === method ? colors.white : (disabled ? colors.textSecondary : colors.textSecondary)}
            />
            <Text
                style={[
                    styles.paymentMethodText,
                    { color: selectedPaymentMethod === method ? colors.white : (disabled ? colors.textSecondary : colors.text) }
                ]}
            >
                {title}
            </Text>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <Header
                title="Review Booking"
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
                {/* Session Summary */}
                <View style={[styles.section, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Session Summary</Text>
                    <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
                        See all your selected time slots
                    </Text>

                    <View style={styles.summaryItem}>
                        <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Topic</Text>
                        <Text style={[styles.summaryValue, { color: colors.text }]}>{bookingData.topic}</Text>
                    </View>

                    <View style={styles.summaryItem}>
                        <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Time</Text>
                        <Text style={[styles.summaryValue, { color: colors.text }]}>{formatTime(bookingData.bookingDate)}</Text>
                    </View>

                    <View style={styles.summaryItem}>
                        <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Contact Method</Text>
                        <Text style={[styles.summaryValue, { color: colors.text }]}>{bookingData.contactMethod === 'email' ? 'Email' : 'WhatsApp'}</Text>
                    </View>

                    <View style={styles.summaryItem}>
                        <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Email Address</Text>
                        <Text style={[styles.summaryValue, { color: colors.text }]}>{bookingData.email}</Text>
                    </View>

                    <View style={styles.summaryItem}>
                        <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Phone Number</Text>
                        <Text style={[styles.summaryValue, { color: colors.text }]}>{bookingData.phone}</Text>
                    </View>

                    <View style={styles.summaryItem}>
                        <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>No of sessions</Text>
                        <Text style={[styles.summaryValue, { color: colors.text }]}>{bookingData.numberOfSessions}</Text>
                    </View>

                    <View style={styles.summaryItem}>
                        <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Date</Text>
                        <Text style={[styles.summaryValue, { color: colors.text }]}>{formatDate(bookingData.bookingDate)}</Text>
                    </View>
                </View>

                {/* Add Note */}
                <View style={[styles.section, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Add a note for your expert</Text>
                    <TextInput
                        style={[styles.noteInput, {
                            backgroundColor: colors.background,
                            color: colors.text,
                            borderColor: colors.border
                        }]}
                        value={note}
                        onChangeText={setNote}
                        placeholder="Write a note..."
                        placeholderTextColor={colors.textSecondary}
                        multiline
                        numberOfLines={4}
                        textAlignVertical="top"
                    />
                </View>

                {/* Payment Details */}
                <View style={[styles.section, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Payment Details</Text>

                    <View style={styles.paymentItem}>
                        <Text style={[styles.paymentLabel, { color: colors.textSecondary }]}>Amount per session</Text>
                        <Text style={[styles.paymentValue, { color: colors.text }]}>
                            ₦{bookingData.expertFee.toLocaleString()}
                        </Text>
                    </View>

                    <View style={styles.paymentItem}>
                        <Text style={[styles.paymentLabel, { color: colors.textSecondary }]}>No of sessions</Text>
                        <Text style={[styles.paymentValue, { color: colors.text }]}>{bookingData.numberOfSessions}</Text>
                    </View>

                    {selectedPaymentMethod === 'wallet' && (
                        <View style={styles.paymentItem}>
                            <Text style={[styles.paymentLabel, { color: colors.textSecondary }]}>Transaction fee

                            </Text>
                            {isChargesLoading ? (
                                <Text style={[styles.paymentValue, { color: colors.textSecondary }]}>Calculating...</Text>
                            ) : chargesError ? (
                                <Text style={[styles.paymentValue, { color: colors.error }]}>--</Text>
                            ) : (
                                <Text style={[styles.paymentValue, { color: colors.text }]}>₦{paymentCharge.toLocaleString()}</Text>
                            )}
                        </View>
                    )}

                    <View style={[styles.paymentItem, styles.totalItem]}>
                        <Text style={[styles.paymentLabel, { color: colors.text }]}>Total Amount</Text>
                        <Text style={[styles.paymentValue, { color: colors.text }]}>
                            ₦{grandTotal.toLocaleString()}
                        </Text>
                    </View>
                </View>

                {/* Payment Method */}
                <View style={[styles.section, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Payment Method</Text>

                    <View style={styles.paymentMethodsContainer}>
                        {renderPaymentMethod('wallet', 'Wallet', 'credit-card')}
                        {renderPaymentMethod('card', 'Card', 'credit-card')}
                        {/* {renderPaymentMethod('transfer', 'Transfer', 'send', true)} */}
                    </View>

                    {selectedPaymentMethod === 'wallet' && (
                        <View style={styles.walletInfo}>
                            {walletLoading ? (
                                <View style={styles.walletItem}>
                                    <Text style={[styles.walletLabel, { color: colors.textSecondary }]}>Loading wallet balance...</Text>
                                </View>
                            ) : walletError ? (
                                <View style={styles.walletItem}>
                                    <Text style={[styles.walletLabel, { color: colors.error }]}>Failed to load wallet balance</Text>
                                </View>
                            ) : (
                                <View style={styles.walletItem}>
                                    <Text style={[styles.walletLabel, { color: colors.textSecondary }]}>Available Balance</Text>
                                    <Text style={[styles.walletValue, { color: colors.text }]}>
                                        ₦{walletBalance.toLocaleString()}
                                    </Text>
                                </View>
                            )}

                            {!walletLoading && !walletError && (
                                <View style={styles.walletItem}>
                                    <Text style={[styles.walletLabel, { color: colors.textSecondary }]}>Remaining Amount</Text>
                                    <Text style={[styles.walletValue, { color: remainingAmount < 0 ? colors.error : colors.text }]}>
                                        ₦{remainingAmount.toLocaleString()}
                                    </Text>
                                </View>
                            )}

                            {!isWalletSufficient && !walletLoading && !walletError && (
                                <View style={styles.insufficientBalance}>
                                    <Text style={[styles.insufficientText, { color: colors.error }]}>
                                        Insufficient wallet balance. Please top up or select another payment method.
                                    </Text>
                                    <TouchableOpacity
                                        style={[styles.addMoneyButton, { backgroundColor: colors.primary }]}
                                        onPress={() => router.push('/(tabs)/wallet')}
                                    >
                                        <Text style={[styles.addMoneyText, { color: colors.white }]}>
                                            Add Money to Wallet
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>
                    )}
                </View>
            </KeyboardAwareScrollView>

            {/* Error Messages */}
            {(bookingError || paymentError) && (
                <View style={[styles.errorContainer, { backgroundColor: colors.error + '20' }]}>
                    <Text style={[styles.errorText, { color: colors.error }]}>
                        {bookingError || paymentError}
                    </Text>
                </View>
            )}

            {/* Success Message */}
            {/* {paymentSuccess && (
                <View style={[styles.successContainer, { backgroundColor: colors.primary + '20' }]}>
                    <Text style={[styles.successText, { color: colors.primary }]}>
                        Payment initialized successfully!
                    </Text>
                </View>
            )} */}

            {/* Confirm Booking Button */}
            <View style={styles.footer}>
                <TouchableOpacity
                    style={[
                        styles.confirmButton,
                        {
                            backgroundColor: bookingLoading || paymentLoading || isPayingWithWallet || isPaymentCallbackPending || walletLoading || (selectedPaymentMethod === 'wallet' && !isWalletSufficient)
                                ? colors.border
                                : colors.primary
                        }
                    ]}
                    onPress={handleConfirmBooking}
                    disabled={bookingLoading || paymentLoading || isPayingWithWallet || isPaymentCallbackPending || walletLoading || (selectedPaymentMethod === 'wallet' && !isWalletSufficient)}
                >
                    <Text style={[styles.confirmButtonText, { color: colors.white }]}>
                        {bookingLoading
                            ? 'Booking session...'
                            : paymentLoading || isPayingWithWallet || isPaymentCallbackPending
                                ? 'Processing payment...'
                                : walletLoading
                                    ? 'Loading wallet...'
                                    : 'Book a session'}
                    </Text>
                </TouchableOpacity>
            </View>

            {/* Loader */}
            <Loader isVisible={bookingLoading || paymentLoading || isPayingWithWallet || isPaymentCallbackPending} message="Processing your order..." />

            {/* Paystack Modal for Card Payments */}
            {showPaystack && (
                <PaystackModal
                    visible={showPaystack}
                    publicKey={process.env.EXPO_PUBLIC_PAYSTACKKEY || ''}
                    email={profile?.email || ''}
                    amount={amount}
                    reference={paystackReference}
                    onSuccess={(response) => {
                        setShowPaystack(false);
                        // Process payment callback
                        paymentCallback(
                            { reference: paystackReference },
                            {
                                onSuccess: async () => {
                                    navigateToConfirmation();
                                },
                                onError: (error) => {
                                    console.error('Payment callback error:', error);
                                    Alert.alert(
                                        'Payment',
                                        error?.response?.data?.description || 'Failed to complete payment. Please contact support.',
                                        [{ text: 'OK' }]
                                    );
                                }
                            }
                        );
                    }}
                    onCancel={() => {
                        setShowPaystack(false);
                        Alert.alert(
                            'Payment Cancelled',
                            'Your session was booked but payment was cancelled. Please contact support to complete payment.',
                            [
                                {
                                    text: 'OK',
                                }
                            ]
                        );
                    }}
                />
            )}

            {/* OTP Verification Modal */}
            {showOtpModal && (
                <VerificationCodeModal
                    email={profile?.email || ''}
                    visible={true}
                    onClose={() => setShowOtpModal(false)}
                    onVerify={handleOtpVerify}
                    transactionId={pendingTransactionId || ''}
                    loading={paymentLoading || isPayingWithWallet || isPaymentCallbackPending}
                />
            )}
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
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 18,
        fontFamily: 'Poppins-SemiBold',
        marginBottom: 4,
    },
    sectionSubtitle: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        marginBottom: 16,
    },
    summaryItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    summaryLabel: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
    },
    summaryValue: {
        fontSize: 14,
        fontFamily: 'Poppins-Medium',
    },
    noteInput: {
        height: 100,
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingTop: 12,
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
        marginTop: 8,
    },
    paymentItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
    },
    paymentLabel: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
    },
    paymentValue: {
        fontSize: 14,
        fontFamily: 'Poppins-Medium',
    },
    totalItem: {
        borderTopWidth: 1,
        borderTopColor: '#F0F0F0',
        marginTop: 8,
        paddingTop: 16,
    },
    paymentMethodsContainer: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 12,
    },
    paymentMethodButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: 48,
        borderRadius: 8,
        borderWidth: 1,
        gap: 8,
    },
    paymentMethodText: {
        fontSize: 14,
        fontFamily: 'Poppins-Medium',
    },
    walletInfo: {
        marginTop: 16,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#F0F0F0',
    },
    walletItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 4,
    },
    walletLabel: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
    },
    walletValue: {
        fontSize: 14,
        fontFamily: 'Poppins-Medium',
    },
    insufficientBalance: {
        marginTop: 12,
        padding: 12,
        borderRadius: 8,
        backgroundColor: '#FEF2F2',
    },
    insufficientText: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        marginBottom: 8,
    },
    addMoneyButton: {
        height: 40,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    addMoneyText: {
        fontSize: 14,
        fontFamily: 'Poppins-Medium',
    },
    footer: {
        padding: 16,
        paddingBottom: Platform.OS === 'ios' ? 34 : 16,
    },
    confirmButton: {
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    confirmButtonText: {
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold',
    },
    errorContainer: {
        margin: 16,
        padding: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#FEE2E2',
    },
    errorText: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        textAlign: 'center',
    },
    successContainer: {
        margin: 16,
        padding: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#DCFCE7',
    },
    successText: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        textAlign: 'center',
    },
}); 