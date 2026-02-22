import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import VerificationCodeModal from '../components/VerificationCodeModal';
import { useTheme } from '@/context/ThemeContext';
import { showToast } from '@/utils/toast';

const VerificationScreen = () => {
    const { theme } = useTheme();
    const userEmail = "user@example.com"; // Replace with actual user email

    const handleVerifyCode = async (code: string) => {
        try {
            // Here you would typically make an API call to verify the code
            console.log('Verifying code:', code);

            // Example API call:
            // const response = await verifyCode(code);
            // if (response.success) {
            //     router.push('/success');
            // }

            showToast.success('Code verified successfully!');
        } catch (error) {
            showToast.error('Failed to verify code');
            console.error('Verification error:', error);
        }
    };

    const handleResendCode = async () => {
        try {
            // Here you would typically make an API call to resend the code
            console.log('Resending code to:', userEmail);

            // Example API call:
            // await resendVerificationCode(userEmail);

            showToast.success('Verification code resent!');
        } catch (error) {
            showToast.error('Failed to resend code');
            console.error('Resend error:', error);
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <VerificationCodeModal
                email={userEmail}
                onVerify={handleVerifyCode}
                onResend={handleResendCode}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});

export default VerificationScreen; 