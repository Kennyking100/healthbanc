import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { ChevronLeft } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import LottieView from 'lottie-react-native';

export default function EmailSentScreen() {
    const { theme } = useTheme();
    const colors = theme.colors;
    const params = useLocalSearchParams();
    const email = typeof params.email === 'string' ? params.email : '';

    const handleBack = () => {
        router.replace('/login');
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
            <View style={styles.header}>
                <TouchableOpacity onPress={handleBack} style={styles.backButton}>
                    <ChevronLeft size={28} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.title, { color: colors.text }]}>Forget Password</Text>
            </View>
            <View style={styles.content}>
                <LottieView
                    source={require('@/assets/lottie/email_sent.json')}
                    autoPlay
                    loop={false}
                    style={styles.illustration}
                />
                <Text style={[styles.mainText, { color: colors.text }]}>Your email is on the way</Text>
                <Text style={[styles.subText, { color: colors.textSecondary }]}>Check your email {email} and follow the instructions to reset your password</Text>
            </View>
            <View style={styles.bottomContainer}>
                <TouchableOpacity
                    style={[styles.button, { backgroundColor: colors.primary, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }]}
                    onPress={handleBack}
                >
                    <ChevronLeft size={22} color={colors.staticWhite} style={{ marginRight: 8 }} />
                    <Text style={styles.buttonText}>Back to Login</Text>
                </TouchableOpacity>
            </View>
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
    content: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 24,
    },
    illustration: {
        width: 220,
        height: 220,
        marginBottom: 40,
    },
    mainText: {
        fontSize: 26,
        fontFamily: 'Poppins-SemiBold',
        marginBottom: 16,
        textAlign: 'center',
    },
    subText: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
        textAlign: 'center',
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