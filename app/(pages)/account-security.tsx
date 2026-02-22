import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, SafeAreaView, Alert, Platform } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { router } from 'expo-router';
import Header from '@/components/ui/header';
import { Ionicons } from '@expo/vector-icons';
import { useChangePassword, useVerifyPasswordChange } from '@/hooks/useAuths';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import Loader from '@/components/Loader';
import GeneralVerificationModal from '@/app/components/GeneralVerificationModal';
import { encryptData } from '@/utils/crypto';

export default function AccountSecurityScreen() {
    const { theme } = useTheme();
    const colors = theme.colors;

    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [showVerificationModal, setShowVerificationModal] = useState(false);

    const changePassword = useChangePassword();
    const verifyPasswordChange = useVerifyPasswordChange();

    const handleChangePassword = async () => {
        if (!currentPassword || !newPassword || !confirmPassword) {
            Alert.alert('Password Change', 'Please fill in all fields');
            return;
        }

        if (newPassword !== confirmPassword) {
            Alert.alert('Password Change', 'New passwords do not match');
            return;
        }

        setLoading(true);
        try {
            // Encrypt passwords before sending to API
            const encryptedCurrentPassword = encryptData(currentPassword);
            const encryptedNewPassword = encryptData(newPassword);

            const response = await changePassword.mutateAsync({
                currentPassword: encryptedCurrentPassword,
                newPassword: encryptedNewPassword
            });
            console.log('response passsword', response)

            if (response?.data?.code === '00') {
                setShowVerificationModal(true);
            } else {
                console.log('response passsword else', response)
                Alert.alert('Password Change', response?.data?.description || 'Failed to change password');
            }
        } catch (error: any) {
            console.log('response passsword error', error)
            Alert.alert('Password Change', error?.data?.description || error.message || 'Failed to change password');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyCode = async (code: string) => {
        try {
            const response = await verifyPasswordChange.mutateAsync({ otpCode: code });

            if (response?.data?.code === '00') {
                Alert.alert('Success', 'Password changed successfully');
                setShowVerificationModal(false);
                router.back();
            } else {
                Alert.alert('Password Change', response?.data?.description || 'Failed to verify password change');
            }
        } catch (error: any) {
            Alert.alert('Password Change', error?.data?.description || error.message || 'Failed to verify password change');
        }
    };

    const handleResendCode = async () => {
        try {
            // Here you would typically make an API call to resend the code
            console.log('Resending verification code...');
            // TODO: Implement resend logic
            Alert.alert('Success', 'Verification code has been resent');
        } catch (error: any) {
            Alert.alert('Password Change', error?.message || 'Failed to resend code');
        }
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.white }]}>
            <Header title="Change Password" />
            <KeyboardAwareScrollView
                style={[styles.content, { backgroundColor: colors.background }]}
                contentContainerStyle={{ flexGrow: 1 }}
                showsVerticalScrollIndicator={false}
                enableOnAndroid={true}
                enableAutomaticScroll={true}
                extraHeight={Platform.OS === 'ios' ? 150 : 200}
                extraScrollHeight={Platform.OS === 'ios' ? 150 : 200}
                keyboardOpeningTime={250}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
            >
                <Text style={[styles.description, { color: colors.text }]}>
                    Change your password to a new one
                </Text>

                <View style={styles.section}>
                    <Text style={[styles.label, { color: colors.text }]}>Old password</Text>
                    <View style={[styles.passwordInput, {
                        backgroundColor: colors.surface,
                        borderColor: colors.border
                    }]}>
                        <TextInput
                            style={[styles.input, { color: colors.text }]}
                            value={currentPassword}
                            onChangeText={setCurrentPassword}
                            placeholder="Password"
                            placeholderTextColor={colors.textSecondary}
                            secureTextEntry={!showCurrentPassword}
                        />
                        <TouchableOpacity
                            onPress={() => setShowCurrentPassword(!showCurrentPassword)}
                            style={styles.eyeButton}
                        >
                            <Ionicons
                                name={showCurrentPassword ? "eye-off" : "eye-off-outline"}
                                size={24}
                                color={colors.textSecondary}
                            />
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={[styles.label, { color: colors.text }]}>New Password</Text>
                    <View style={[styles.passwordInput, {
                        backgroundColor: colors.surface,
                        borderColor: colors.border
                    }]}>
                        <TextInput
                            style={[styles.input, { color: colors.text }]}
                            value={newPassword}
                            onChangeText={setNewPassword}
                            placeholder="Password"
                            placeholderTextColor={colors.textSecondary}
                            secureTextEntry={!showNewPassword}
                        />
                        <TouchableOpacity
                            onPress={() => setShowNewPassword(!showNewPassword)}
                            style={styles.eyeButton}
                        >
                            <Ionicons
                                name={showNewPassword ? "eye-off" : "eye-off-outline"}
                                size={24}
                                color={colors.textSecondary}
                            />
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={[styles.label, { color: colors.text }]}>Confirm New Password</Text>
                    <View style={[styles.passwordInput, {
                        backgroundColor: colors.surface,
                        borderColor: newPassword && confirmPassword && newPassword !== confirmPassword ? colors.error : colors.border
                    }]}>
                        <TextInput
                            style={[styles.input, { color: colors.text }]}
                            value={confirmPassword}
                            onChangeText={setConfirmPassword}
                            placeholder="Password"
                            placeholderTextColor={colors.textSecondary}
                            secureTextEntry={!showConfirmPassword}
                        />
                        <TouchableOpacity
                            onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                            style={styles.eyeButton}
                        >
                            <Ionicons
                                name={showConfirmPassword ? "eye-off" : "eye-off-outline"}
                                size={24}
                                color={colors.textSecondary}
                            />
                        </TouchableOpacity>
                    </View>
                    {newPassword && confirmPassword && newPassword !== confirmPassword && (
                        <Text style={[styles.errorText, { color: colors.error }]}>
                            Passwords do not match
                        </Text>
                    )}
                </View>

                <Loader isVisible={loading} message="Processing..." />

                <TouchableOpacity
                    style={[styles.changeButton, {
                        backgroundColor: colors.primary,
                        opacity: loading ? 0.7 : 1
                    }]}
                    onPress={handleChangePassword}
                    disabled={loading}
                >
                    <Text style={styles.changeButtonText}>Change Password</Text>
                </TouchableOpacity>
            </KeyboardAwareScrollView>

            <GeneralVerificationModal
                title="Verify Password Change"
                subtitle="Please enter the verification code sent to your email to confirm your password change."
                visible={showVerificationModal}
                onClose={() => setShowVerificationModal(false)}
                onVerify={handleVerifyCode}
                onResend={handleResendCode}
                showResend={true}
                initialTimer={60}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        flex: 1,
        paddingHorizontal: 24,
    },
    description: {
        fontSize: 20,
        fontFamily: 'Poppins-Regular',
        marginTop: 24,
        marginBottom: 32,
    },
    section: {
        marginBottom: 24,
    },
    label: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
        marginBottom: 12,
    },
    passwordInput: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 4,
        height: 56,
    },
    input: {
        flex: 1,
        paddingHorizontal: 16,
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
    },
    eyeButton: {
        paddingHorizontal: 16,
        height: '100%',
        justifyContent: 'center',
    },
    errorText: {
        fontSize: 12,
        fontFamily: 'Poppins-Regular',
        marginTop: 8,
    },
    changeButton: {
        height: 56,
        borderRadius: 100,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 'auto',
        marginBottom: 24,
    },
    changeButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold',
    },
}); 