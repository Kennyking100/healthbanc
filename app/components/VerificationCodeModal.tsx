import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    TextInput,
    StyleSheet,
    TouchableOpacity,
    KeyboardAvoidingView,
    Platform,
    Modal,
    Dimensions,
    Alert,
    ActivityIndicator,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useTheme } from '@/context/ThemeContext';
import { useResendOtpHook } from '@/hooks/usePayment';

interface VerificationCodeModalProps {
    email: string;
    onVerify: (code: string) => void;
    onResend?: () => void;
    visible: boolean;
    onClose: () => void;
    transactionId: number | string;
    loading?: boolean;
}

const VerificationCodeModal: React.FC<VerificationCodeModalProps> = ({
    email,
    onVerify,
    onResend,
    visible,
    onClose,
    transactionId,
    loading = false,
}) => {
    const { theme } = useTheme();
    const colors = theme.colors;
    const [code, setCode] = useState(['', '', '', '', '', '']);
    const inputRefs = useRef<Array<TextInput | null>>([]);
    const [timer, setTimer] = useState(60); // Start with 60 seconds
    const [isFirstLoad, setIsFirstLoad] = useState(true);
    const { mutate: resendOtp, isPending: isResending } = useResendOtpHook();

    useEffect(() => {
        if (visible && isFirstLoad) {
            setIsFirstLoad(false);
            setTimer(60);
        }
    }, [visible]);

    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (timer > 0) {
            interval = setInterval(() => {
                setTimer((prev) => prev - 1);
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [timer]);

    const handleCodeChange = (text: string, index: number) => {
        if (text.length > 1) {
            text = text[text.length - 1];
        }

        const newCode = [...code];
        newCode[index] = text;
        setCode(newCode);

        // Move to next input if there's a value
        if (text && index < 5) {
            inputRefs.current[index + 1]?.focus();
        }
    };

    const handleKeyPress = (e: any, index: number) => {
        if (e.nativeEvent.key === 'Backspace' && !code[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    const handleVerify = () => {
        const completeCode = code.join('');
        if (completeCode.length === 6 && !loading) {
            onVerify(completeCode);
        }
    };

    const handleResendCode = async () => {
        if (timer > 0 || loading) return; // Prevent calling while timer is still active or loading

        try {
            await resendOtp({ transactionId: Number(transactionId) });
            setTimer(30); // Reset timer to 30 seconds after successful resend
            Alert.alert('Success', 'Verification code has been resent.');
            onResend && onResend();
        } catch (error: any) {
            Alert.alert('Verification', error?.response?.data?.description || 'Failed to resend code');
        }
    };

    const isCodeComplete = code.every(digit => digit !== '');
    const isResendDisabled = timer > 0 || isResending || loading;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={() => {
                if (!loading) onClose();
            }}
        >
            <KeyboardAwareScrollView
                enableOnAndroid={true}
                enableAutomaticScroll={true}
                extraHeight={Platform.OS === 'ios' ? 150 : 200}
                extraScrollHeight={Platform.OS === 'ios' ? 150 : 200}
                keyboardOpeningTime={250}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}
            >
                <TouchableOpacity
                    style={[styles.overlay, { backgroundColor: 'rgba(0, 0, 0, 0.5)' }]}
                    activeOpacity={1}
                    onPress={() => {
                        if (!loading) onClose();
                    }}
                >
                    <TouchableOpacity
                        activeOpacity={1}
                        onPress={(e) => e.stopPropagation()}
                    >
                        <View style={[styles.modalContainer, {
                            backgroundColor: colors.background,
                            borderColor: colors.border,
                            borderTopWidth: 1,
                        }]}
                        >
                            <View style={[styles.handle, { backgroundColor: colors.border }]} />
                            <View style={styles.content}>
                                <Text style={[styles.title, { color: colors.text }]}>
                                    Enter your verification code
                                </Text>
                                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                                    Enter the code sent to {email} to verify your email.
                                </Text>

                                <Text style={[styles.label, { color: colors.text }]}>Enter Code</Text>

                                <View style={styles.codeContainer}>
                                    {code.map((digit, index) => (
                                        <TextInput
                                            key={index}
                                            ref={(ref) => {
                                                inputRefs.current[index] = ref;
                                            }}
                                            style={[
                                                styles.codeInput,
                                                { borderColor: colors.border, color: colors.text, opacity: loading ? 0.6 : 1 },
                                            ]}
                                            value={digit}
                                            onChangeText={(text) => handleCodeChange(text, index)}
                                            onKeyPress={(e) => handleKeyPress(e, index)}
                                            keyboardType="number-pad"
                                            maxLength={1}
                                            selectTextOnFocus
                                            editable={!loading}
                                        />
                                    ))}
                                </View>
                                <View style={styles.resendContainer}>
                                    <Text style={[styles.resendText, { color: colors.textSecondary }]}>
                                        If you did not receive the code.
                                    </Text>
                                    <TouchableOpacity
                                        onPress={handleResendCode}
                                        disabled={isResendDisabled}
                                    >
                                        <Text style={[
                                            styles.resendLink,
                                            { color: isResendDisabled ? colors.textSecondary : colors.primary }
                                        ]}>
                                            {isResendDisabled ? `Resend code (${timer}s)` : 'Resend code'}
                                        </Text>
                                    </TouchableOpacity>
                                </View>

                                <TouchableOpacity
                                    style={[
                                        styles.verifyButton,
                                        {
                                            backgroundColor: isCodeComplete && !loading ? colors.primary : colors.border,
                                            opacity: isCodeComplete && !loading ? 1 : 0.5
                                        }
                                    ]}
                                    onPress={handleVerify}
                                    disabled={!isCodeComplete || loading}
                                >
                                    {loading ? (
                                        <ActivityIndicator color="#fff" />
                                    ) : (
                                        <Text style={[
                                            styles.verifyButtonText,
                                            { color: isCodeComplete ? '#fff' : colors.textSecondary }
                                        ]}>Verify Code to Continue</Text>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>
                    </TouchableOpacity>
                </TouchableOpacity>
            </KeyboardAwareScrollView>
        </Modal>
    );
};

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    modalContainer: {
        height: SCREEN_HEIGHT * 0.6,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingTop: 8,
    },
    handle: {
        width: 40,
        height: 4,
        borderRadius: 2,
        alignSelf: 'center',
        marginBottom: 8,
    },
    content: {
        padding: 20,
    },
    title: {
        fontSize: 24,
        fontFamily: 'Poppins-SemiBold',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
        marginBottom: 24,
    },
    label: {
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
        marginBottom: 16,
    },
    codeContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 24,
    },
    codeInput: {
        width: 48,
        height: 48,
        borderWidth: 1,
        borderRadius: 8,
        textAlign: 'center',
        fontSize: 24,
        fontFamily: 'Poppins-Medium',
    },
    resendContainer: {
        alignItems: 'center',
        marginBottom: 16,
    },
    resendText: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        marginBottom: 4,
    },
    resendLink: {
        fontSize: 14,
        fontFamily: 'Poppins-SemiBold',
    },
    verifyButton: {
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
    },
    verifyButtonText: {
        color: '#fff',
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold',
    },
});

export default VerificationCodeModal; 