import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    Platform,
    Image,
    Alert,
    Linking,
    AppState
} from 'react-native';
// import * as Notifications from 'expo-notifications';
import GifImage from '@lowkeychat/react-native-gif';
import GifCom from './ui/mygif';
import messaging, { FirebaseMessagingTypes } from '@react-native-firebase/messaging';
import { useTheme } from '@/context/ThemeContext';
import { useNotifications } from '@/context/NotificationContext';

interface PushNotificationModalProps {
    visible: boolean;
    onEnable: () => void;
    onSkip: () => void;
}

export function PushNotificationModal({ visible, onEnable, onSkip }: PushNotificationModalProps) {
    const { theme } = useTheme();
    const colors = theme.colors;
    const [isCheckingPermission, setIsCheckingPermission] = useState(false);
    const { fcmToken } = useNotifications();

    const checkAndRequestPermission = async () => {
        try {
            if (isCheckingPermission) return;
            setIsCheckingPermission(true);

            // For Android, ensure device is registered
            if (Platform.OS === 'android') {
                await messaging().registerDeviceForRemoteMessages();
            }

            // Check current permission status
            const currentStatus = await messaging().hasPermission();
            console.log('Current status:....................', currentStatus);

            // If already authorized, proceed
            if (currentStatus === messaging.AuthorizationStatus.AUTHORIZED ||
                currentStatus === messaging.AuthorizationStatus.PROVISIONAL) {
                onEnable();
                return;
            }

            // If permission is not determined, request it
            if (currentStatus === messaging.AuthorizationStatus.NOT_DETERMINED) {
                const authStatus = await messaging().requestPermission({
                    sound: true,
                    alert: true,
                    badge: true,
                });
                console.log('Auth status:....................', authStatus);
                if (authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
                    authStatus === messaging.AuthorizationStatus.PROVISIONAL) {
                    // Get FCM token if not already available
                    if (!fcmToken) {
                        await messaging().getToken();
                    }
                    onEnable();
                    return;
                }
            }

            // If we get here, permission was denied
            Alert.alert(
                'Notifications Disabled',
                'To receive important updates, please enable notifications in your device settings.',
                [
                    { text: 'Cancel', style: 'cancel' },
                    {
                        text: 'Open Settings',
                        onPress: async () => {
                            if (Platform.OS === 'ios') {
                                await Linking.openURL('app-settings:');
                            } else {
                                await Linking.openSettings();
                            }
                            // Add listener for when app comes back to foreground
                            const subscription = AppState.addEventListener('change', async (nextAppState) => {
                                if (nextAppState === 'active') {
                                    // Check permission status after delay
                                    setTimeout(async () => {
                                        const newStatus = await messaging().hasPermission();
                                        if (newStatus === messaging.AuthorizationStatus.AUTHORIZED ||
                                            newStatus === messaging.AuthorizationStatus.PROVISIONAL) {
                                            onEnable();
                                        }
                                    }, 500);
                                    subscription.remove();
                                }
                            });
                        }
                    }
                ]
            );
        } catch (error) {
            console.error('Error requesting notification permission:', error);
            Alert.alert('Notifications', 'Failed to enable notifications. Please try again.');
        } finally {
            setIsCheckingPermission(false);
        }
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
        >
            <View style={[styles.overlay, { backgroundColor: 'rgba(0, 0, 0, 0.3)' }]}>
                <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
                    <View style={styles.iconContainer}>
                        {/* <GifCom
                            source={require('@/assets/icons/notification.gif')}
                            style={styles.icon}
                        /> */}
                        <Image
                            source={require('@/assets/icons/notification.gif')}
                            style={styles.icon}
                            resizeMode="contain"

                        />
                    </View>

                    <Text style={[styles.title, { color: colors.text }]}>Enable Notifications</Text>
                    <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                        Stay updated with personalized health reminders, appointment notifications, and wellness tips tailored just for you.
                    </Text>

                    <TouchableOpacity
                        style={[styles.enableButton, { backgroundColor: colors.primary }]}
                        onPress={checkAndRequestPermission}
                        disabled={isCheckingPermission}
                    >
                        <Text style={[styles.enableButtonText, { color: colors.white }]}>
                            {isCheckingPermission ? 'Checking...' : 'Enable Notifications'}
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.skipButton}
                        onPress={onSkip}
                        disabled={isCheckingPermission}
                    >
                        <Text style={[styles.skipButtonText, { color: colors.primary }]}>
                            Not Now
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.3)',
        justifyContent: 'center',
        alignItems: 'center',
        ...Platform.select({
            web: {
                backdropFilter: 'blur(4px)',
            },
        }),
    },
    modalContent: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 24,
        width: '90%',
        maxWidth: 400,
        alignItems: 'center',
        ...Platform.select({
            web: {
                boxShadow: '0px 4px 24px rgba(0, 0, 0, 0.1)',
            },
            default: {
                elevation: 5,
                shadowColor: '#000',
                shadowOffset: {
                    width: 0,
                    height: 2,
                },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,
            },
        }),
    },
    iconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#F8F9FA',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
        position: 'relative',
    },
    badge: {
        position: 'absolute',
        top: 0,
        right: 0,
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#4285FA',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#FFFFFF',
    },
    badgeText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontFamily: 'Poppins-Medium',
    },
    icon: {
        width: '100%',
        height: "100%",
        // tintColor: '#4285FA',
    },
    title: {
        fontSize: 24,
        fontFamily: 'Poppins-SemiBold',
        color: '#141414',
        textAlign: 'center',
        marginBottom: 12,
    },
    subtitle: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
        color: '#666666',
        textAlign: 'center',
        marginBottom: 32,
        lineHeight: 24,
    },
    enableButton: {
        backgroundColor: '#4285FA',
        borderRadius: 32,
        paddingVertical: 16,
        paddingHorizontal: 32,
        width: '100%',
        marginBottom: 16,
    },
    enableButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
        textAlign: 'center',
    },
    skipButton: {
        paddingVertical: 8,
    },
    skipButtonText: {
        color: '#4285F4',
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
        textAlign: 'center',
    },
});