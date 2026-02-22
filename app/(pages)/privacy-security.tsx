import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch, SafeAreaView, Alert, ActivityIndicator } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { router } from 'expo-router';
import Header from '@/components/ui/header';
import { Ionicons } from '@expo/vector-icons';
import { BiometricAuth } from '@/app/utils/biometricAuth';
import { useUserDataStore } from '@/store/userDataStore';

export default function PrivacySecurityScreen() {
    const { theme } = useTheme();
    const profile = useUserDataStore(state => state.profile);
    const colors = theme.colors;
    const [biometricEnabled, setBiometricEnabled] = useState(false);
    const [isBiometricAvailable, setIsBiometricAvailable] = useState(false);
    const [biometricType, setBiometricType] = useState('Biometric');
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        checkBiometricAvailability();
    }, []);

    const checkBiometricAvailability = async () => {
        try {
            const available = await BiometricAuth.isBiometricAvailable();
            setIsBiometricAvailable(available);

            if (available) {
                const type = await BiometricAuth.getBiometricType();
                setBiometricType(type);

                // Check if credentials are already stored
                const existingCredentials = await BiometricAuth.getCredentials();
                setBiometricEnabled(!!existingCredentials);
            }
        } catch (error) {
            console.error('Error checking biometric availability:', error);
        }
    };

    const handleBiometricToggle = async (value: boolean) => {
        if (isLoading) return;

        setIsLoading(true);

        try {
            if (value) {
                // Enabling Biometric Authentication
                const isAuthenticated = await BiometricAuth.authenticate();
                if (!isAuthenticated) {
                    setBiometricEnabled(false);
                    Alert.alert(
                        "Authentication Failed",
                        "Biometric authentication was not successful.",
                        [{ text: "OK" }]
                    );
                    return;
                }

                const existingCredentials = await BiometricAuth.getCredentials();

                if (!existingCredentials && profile) {
                    if (!profile.email) {
                        setBiometricEnabled(false);
                        Alert.alert(
                            "Email Address Required",
                            "Email address is required to enable biometric authentication. Please update your profile.",
                            [{ text: "OK" }]
                        );
                        return;
                    }

                    // Check if user is a Google user (custom field isGoogleUser)
                    if (profile.isGoogleUser) {
                        // Google user: save Google credentials after biometric auth
                        try {
                            await BiometricAuth.saveGoogleCredentials(
                                profile.email,
                                profile.firstName || '',
                                profile.lastName || ''
                            );
                            setBiometricEnabled(true);
                            Alert.alert(
                                `${biometricType} Enabled`,
                                `Your ${biometricType} has been enabled for quick login (Google account).`,
                                [{ text: "OK" }]
                            );
                        } catch (error) {
                            console.error('Error saving Google credentials:', error);
                            setBiometricEnabled(false);
                            Alert.alert(
                                "Failed to Save Credentials",
                                "Failed to save credentials. Please try again.",
                                [{ text: "OK" }]
                            );
                        }
                        setIsLoading(false);
                        return;
                    }

                    // Email/password user: prompt for password
                    Alert.prompt(
                        "Enter Password",
                        `Please enter your password to enable ${biometricType}`,
                        [
                            {
                                text: "Cancel",
                                style: "cancel",
                                onPress: () => {
                                    setBiometricEnabled(false);
                                    setIsLoading(false);
                                }
                            },
                            {
                                text: "Enable",
                                onPress: async (password) => {
                                    if (password) {
                                        try {
                                            await BiometricAuth.saveCredentials({
                                                email: profile.email || '',
                                                password: password,
                                                authType: 'email'
                                            });
                                            setBiometricEnabled(true);
                                            Alert.alert(
                                                `${biometricType} Enabled`,
                                                `Your ${biometricType} has been enabled for quick login.`,
                                                [{ text: "OK" }]
                                            );
                                        } catch (error) {
                                            console.error('Error saving credentials:', error);
                                            setBiometricEnabled(false);
                                            Alert.alert(
                                                "Failed to Save Credentials",
                                                "Failed to save credentials. Please try again.",
                                                [{ text: "OK" }]
                                            );
                                        }
                                    } else {
                                        setBiometricEnabled(false);
                                        Alert.alert(
                                            "Password Required",
                                            "Password is required to enable biometric authentication",
                                            [{ text: "OK" }]
                                        );
                                    }
                                    setIsLoading(false);
                                }
                            }
                        ],
                        "secure-text"
                    );
                } else if (existingCredentials) {
                    setBiometricEnabled(true);
                    Alert.alert(
                        `${biometricType} Enabled`,
                        `Your ${biometricType} has been enabled for quick login.`,
                        [{ text: "OK" }]
                    );
                }
            } else {
                // Disabling Biometric Authentication
                const isAuthenticated = await BiometricAuth.authenticate();
                if (!isAuthenticated) {
                    setBiometricEnabled(true); // Keep it enabled if authentication fails
                    Alert.alert(
                        "Authentication Failed",
                        "Biometric authentication was not successful. Biometric authentication remains enabled.",
                        [{ text: "OK" }]
                    );
                    return;
                }

                try {
                    await BiometricAuth.removeCredentials();
                    setBiometricEnabled(false);
                    Alert.alert(
                        `${biometricType} Disabled`,
                        `Your ${biometricType} has been disabled.`,
                        [{ text: "OK" }]
                    );
                } catch (error) {
                    console.error('Error removing credentials:', error);
                    setBiometricEnabled(true); // Keep it enabled if removal fails
                    Alert.alert(
                        "Failed to Disable Biometric Authentication",
                        "Failed to disable biometric authentication. Please try again.",
                        [{ text: "OK" }]
                    );
                }
            }
        } catch (error) {
            console.error('Error in handleBiometricToggle:', error);
            setBiometricEnabled(!value); // Revert the toggle
            Alert.alert(
                "Unexpected Error",
                "An unexpected error occurred. Please try again.",
                [{ text: "OK" }]
            );
        } finally {
            setIsLoading(false);
        }
    };

    const handleCloseAccount = () => {
        router.push('/delete-account');
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.white }]}>
            <Header title="Privacy & Security" />
            <ScrollView style={[styles.content, { backgroundColor: colors.background }]}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    Password & Pins
                </Text>

                <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, marginBottom: 50, borderRadius: 10, paddingVertical: 10 }]}>
                    <TouchableOpacity
                        style={styles.option}
                        onPress={() => router.push('/account-security')}
                    >
                        <View style={styles.optionLeft}>
                            <Ionicons name="lock-closed-outline" size={24} color={colors.text} />
                            <Text style={[styles.optionText, { color: colors.text }]}>Change password</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={24} color={colors.textSecondary} />
                    </TouchableOpacity>
                </View>

                {/* <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, paddingVertical: 10, borderRadius: 10 }]}>
                    <View style={styles.option}>
                        <View style={styles.optionLeft}>
                            <Ionicons name="scan-outline" size={24} color={colors.text} />
                            <Text style={[styles.optionText, { color: colors.text }]}>{biometricType}</Text>
                        </View>
                        {isLoading ? (
                            <ActivityIndicator size="small" color={colors.primary} />
                        ) : (
                            <Switch
                                value={biometricEnabled}
                                onValueChange={handleBiometricToggle}
                                trackColor={{ false: colors.border, true: `${colors.primary}80` }}
                                thumbColor={biometricEnabled ? colors.primary : colors.surface}
                                disabled={!isBiometricAvailable || isLoading}
                            />
                        )}
                    </View>
                    {!isBiometricAvailable && (
                        <Text style={[styles.warningText, { color: colors.error }]}>
                            {biometricType} is not available on this device
                        </Text>
                    )}
                </View> */}

                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    Termination
                </Text>

                <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 10, paddingVertical: 10 }]}>
                    <TouchableOpacity
                        style={styles.option}
                        onPress={handleCloseAccount}
                    >
                        <View style={styles.optionLeft}>
                            <Ionicons name="trash-outline" size={24} color={colors.error} />
                            <Text style={[styles.optionText, { color: colors.error }]}>Close my account</Text>
                        </View>
                    </TouchableOpacity>
                </View>
            </ScrollView>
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
    sectionTitle: {
        fontSize: 20,
        fontFamily: 'Poppins-Regular',
        marginTop: 24,
        marginBottom: 16,
    },
    card: {
        borderRadius: 4,
        borderWidth: 1,
        overflow: 'hidden',
    },
    option: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 16,
        paddingHorizontal: 16,
    },
    optionLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    optionText: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
    },
    divider: {
        height: 1,
        marginHorizontal: 16,
    },
    warningText: {
        fontSize: 12,
        fontFamily: 'Poppins-Regular',
        marginLeft: 52,
        marginTop: -8,
        marginBottom: 8,
    },
}); 