import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { VerificationLoadingModal } from '@/components/VerificationLoadingModal';
import { useConfirmAccount, useResendConfirmation } from '@/hooks/useAuths';
import { StatusModal } from '@/components/StatusModal';
import { useTheme } from '@/context/ThemeContext';
export default function VerifyEmail() {
    const { email, payload } = useLocalSearchParams();

    let userDetails = {};
    if (typeof payload === 'string' && payload.trim() !== '') {
        try {
            userDetails = JSON.parse(payload);
        } catch (e) {
            console.error('Failed to parse payload', e);
        }
    }
    const { theme, isDark } = useTheme();
    const styles = StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: '#F8F9FA',
        },
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            paddingVertical: 16,
            backgroundColor: '#FFFFFF',
        },
        backButton: {
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: '#F8F9FA',
            justifyContent: 'center',
            alignItems: 'center',
        },
        headerTitle: {
            fontSize: 16,
            fontFamily: 'Poppins-SemiBold',
            color: '#141414',
        },
        content: {
            flex: 1,
            padding: 24,
        },
        title: {
            fontSize: 24,
            fontFamily: 'Poppins-SemiBold',
            color: '#141414',
            marginBottom: 8,
        },
        subtitle: {
            fontSize: 16,
            fontFamily: 'Poppins-Regular',
            color: '#666666',
            marginBottom: 32,
        },
        codeContainer: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginBottom: 32,
        },
        codeInput: {
            width: 48,
            height: 48,
            borderRadius: 8,
            backgroundColor: '#FFFFFF',
            borderWidth: 1,
            borderColor: theme.colors.primary,

            textAlign: 'center',
            fontSize: 20,
            fontFamily: 'Poppins-Medium',
            color: '#141414',
        },
        codeInputFilled: {
            borderColor: theme.colors.primary,
            backgroundColor: '#F8F9FA',
        },
        verifyButton: {
            padding: 16,
            alignItems: 'center',
            marginBottom: 24,
            backgroundColor: '#4285f4',
            paddingVertical: 16,
            paddingHorizontal: 32,
            borderRadius: 9999,
            shadowColor: '#000',
            width: '100%',
            justifyContent: 'center',
            shadowOffset: {
                width: 0,
                height: 8,
            },
            shadowOpacity: 0.25,
            shadowRadius: 30,
            elevation: 10, // for Android
        },
        verifyButtonDisabled: {
            backgroundColor: '#E0E0E0',
        },
        verifyButtonText: {
            color: '#FFFFFF',
            fontSize: 16,
            fontFamily: 'Poppins-Medium',
        },
        resendContainer: {
            alignItems: 'center',
        },
        resendText: {
            fontSize: 14,
            fontFamily: 'Poppins-Regular',
            color: '#666666',
            marginBottom: 8,
        },
        resendLink: {
            fontSize: 14,
            fontFamily: 'Poppins-Medium',
            color: '#4285F4',
        },
        resendLinkDisabled: {
            color: '#666666',
        },
    });
    const [code, setCode] = useState(['', '', '', '', '', '']);
    const inputRefs = useRef(new Array(6).fill(null));
    const [isLoading, setIsLoading] = useState(false);
    const [loading, setLoading] = useState(false);
    const [timer, setTimer] = useState(30);
    const verifyCode = useConfirmAccount();
    const [subTitle, setSubTitle] = useState('');
    const resendCode = useResendConfirmation();
    const [mystatus, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
    const [message, setMessage] = useState<string | null>(null);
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
        const newCode = [...code];
        newCode[index] = text;
        setCode(newCode);

        // Auto-focus next input
        if (text && index < 5) {
            inputRefs.current[index + 1]?.focus();
        }

    };
    const handleVerification = async (otp) => {
        try {
            const payload = {
                otp,
                email


            };
            console.log('Dispatching verifyCode action with payload:', payload);
            const response = await verifyCode.mutateAsync(payload);
            setIsLoading(false)
            console.log('VerifyCode response:', response);
            if (response.error) {
                console.error('Error during verifyCode:', response.error);
                setIsLoading(false);
                return;
            }
            setIsLoading(false);
            console.log('VerifyCode successful:', response);
            // Navigate or handle success
            router.replace(`/success?userDetails=${encodeURIComponent(JSON.stringify(userDetails))}`);
        } catch (error) {
            setStatus('error');
            setMessage(error.data.description || error.data.message);
            setSubTitle('')
            console.error('Error during verification mutation:', error);
        }
    };
    const handleKeyPress = (e: any, index: number) => {
        if (e.nativeEvent.key === 'Backspace' && !code[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };
    const handleCloseModal = () => {
        setLoading(false); // Close the modal when the user clicks the close button or taps outside
    };
    const handleVerify = async () => {
        setLoading(true);
        setStatus('loading');
        setMessage('Verifying your email...');
        setSubTitle('Please wait while we verify your email');
        const verificationCode = code.join('');

        try {
            // TODO: Implement verification logic here
            console.log('Verifying code:', verificationCode);
            handleVerification(verificationCode);
            // Simulate API call
            // Navigate to next screen on success
        } catch (error) {
            console.error('Verification failed:', error);
        } finally {
            // setIsLoading(false);
        }
    };

    const handleResendCode = async () => {
        console.log('email', email)
        setLoading(true)
        const payload = {
            email,
        };
        if (timer > 0) return; // Prevent calling while timer is still active
        setTimer(30);
        try {
            console.log('Resending code...');
            const response = await resendCode.mutateAsync({ email }); // assuming resendCode expects an email
            console.log('Code resent successfully', response);
            setStatus('success');
            setMessage('Verification code resent successfully');
        } catch (error) {
            setStatus('error');
            setMessage(error.data.description);
            console.error('Error resending code:', error);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity
                    onPress={() => router.back()}
                    style={styles.backButton}
                >
                    <ChevronLeft color="#141414" size={24} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Create Account</Text>
                <View style={{ width: 24 }} />
            </View>

            <View style={styles.content}>
                <Text style={styles.title}>Verify email</Text>
                <Text style={styles.subtitle}>
                    Enter the code sent to {email || 'your email'} to verify your email.
                </Text>

                <View style={styles.codeContainer}>
                    {code.map((digit, index) => (
                        <TextInput
                            key={index}
                            ref={(ref) => (inputRefs.current[index] = ref)}
                            style={[styles.codeInput, digit && styles.codeInputFilled]}
                            maxLength={1}
                            keyboardType="number-pad"
                            value={digit}
                            onChangeText={(text) => handleCodeChange(text, index)}
                            onKeyPress={(e) => handleKeyPress(e, index)}
                            onFocus={() => {

                            }}
                        />
                    ))}
                </View>

                <TouchableOpacity
                    style={[
                        styles.verifyButton,
                        (code.some(digit => !digit) || isLoading) && styles.verifyButtonDisabled
                    ]}
                    onPress={handleVerify}
                    disabled={code.some(digit => !digit) || isLoading}
                >
                    <Text style={styles.verifyButtonText}>
                        {isLoading ? 'Verifying...' : 'Verify Code'}
                    </Text>
                </TouchableOpacity>

                <View style={styles.resendContainer}>
                    <Text style={styles.resendText}>If you did not receive the code.</Text>
                    <TouchableOpacity
                        onPress={handleResendCode}
                        disabled={timer > 0}
                    >
                        <Text style={[
                            styles.resendLink,
                            timer > 0 && styles.resendLinkDisabled
                        ]}>
                            {timer > 0 ? `Resend code (${timer}s)` : 'Resend code'}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
            <StatusModal
                visible={loading}
                mystatus={mystatus}
                message={message}
                onClose={handleCloseModal}
                subtitle={subTitle} // Pass the close function to the modal
            />
            <VerificationLoadingModal visible={isLoading} />

        </SafeAreaView>
    );
}

