import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator, ImageBackground } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/context/ThemeContext';
import { ChevronLeft } from 'lucide-react-native';
import { router } from 'expo-router';
import { useResetPassword } from '@/hooks/useAuths';
import { showToast } from '@/utils/toast';

export default function ForgotPasswordScreen() {
    const { theme } = useTheme();
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [linkSent, setLinkSent] = useState(false);
    const resetPassword = useResetPassword();

    const handleBack = () => {
        router.back();
    };

    const handleContinue = async () => {
        if (!email) return;
        setLoading(true);
        try {
            await resetPassword.mutateAsync({ email });
            showToast.success('Password reset link sent!');
            setLinkSent(true);
            router.replace({ pathname: '/email-sent', params: { email } });
        } catch (error: any) {
            showToast.error(error?.response?.data?.message || 'Failed to send reset link');
            console.log(error);
        } finally {
            setLoading(false);
        }
    };

    const handleBackToLogin = () => {
        router.replace('/login');
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
            <ImageBackground
                source={require('@/assets/images/Bg-pattern.png')}
                style={{ flex: 1 }}
                resizeMode="cover"
                imageStyle={{ opacity: 0.3 }}
            >
                <KeyboardAvoidingView
                    style={{ flex: 1 }}
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
                    enabled
                >
                    <View style={styles.header}>
                        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
                            <ChevronLeft size={28} color={theme.colors.text} />
                        </TouchableOpacity>
                        <Text style={[styles.title, { color: theme.colors.text }]}>Forget Password</Text>
                    </View>
                    <View style={styles.container}>
                        <Text style={[styles.description, { color: theme.colors.text }]}>Enter your email and we'll send you a link to reset your password.</Text>
                        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Email Address</Text>
                        <TextInput
                            style={[styles.input, { color: theme.colors.text, borderColor: theme.colors.border }]}
                            placeholder="Enter your email"
                            placeholderTextColor={theme.colors.textSecondary}
                            value={email}
                            onChangeText={setEmail}
                            autoCapitalize="none"
                            keyboardType="email-address"
                            editable={!linkSent}
                        />
                    </View>
                    <View style={styles.bottomContainer}>
                        {linkSent ? (
                            <TouchableOpacity
                                style={[styles.button, { backgroundColor: theme.colors.primary, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }]}
                                onPress={handleBackToLogin}
                            >
                                <ChevronLeft size={22} color={theme.colors.staticWhite} style={{ marginRight: 8 }} />
                                <Text style={styles.buttonText}>Back to Login</Text>
                            </TouchableOpacity>
                        ) : (
                            <TouchableOpacity
                                style={[styles.button, { backgroundColor: email ? theme.colors.primary : theme.colors.grayLighter }]}
                                onPress={handleContinue}
                                disabled={!email || loading}
                            >
                                {loading ? (
                                    <ActivityIndicator color={theme.colors.staticWhite} />
                                ) : (
                                    <Text style={styles.buttonText}>Continue</Text>
                                )}
                            </TouchableOpacity>
                        )}
                    </View>
                </KeyboardAvoidingView>
            </ImageBackground>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 16,
        marginBottom: 16,
    },
    backButton: {
        marginRight: 8,
        padding: 4,
    },
    title: {
        fontSize: 20,
        fontFamily: 'Poppins-SemiBold',
        flex: 1,
        textAlign: 'center',
        marginRight: 32, // To center title with back button
    },
    container: {
        flex: 1,
        paddingHorizontal: 24,
        paddingTop: 24,
    },
    description: {
        fontSize: 22,
        fontFamily: 'Poppins-SemiBold',
        marginBottom: 32,
    },
    label: {
        fontSize: 14,
        fontFamily: 'Poppins-Medium',
        marginBottom: 8,
    },
    input: {
        borderWidth: 1,
        borderRadius: 12,
        padding: 16,
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
        marginBottom: 16,
    },
    bottomContainer: {
        padding: 24,
        paddingBottom: 40,
    },
    button: {
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        width: '100%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 2,
    },
    buttonText: {
        color: '#fff',
        fontSize: 18,
        fontFamily: 'Poppins-SemiBold',
    },
}); 