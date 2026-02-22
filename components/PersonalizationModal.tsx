import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    Platform,
    Image,
} from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import GifImage from '@lowkeychat/react-native-gif';

interface PersonalizationModalProps {
    visible: boolean;
    onGetStarted: () => void;
    onSkip: () => void;
}

export const PersonalizationModal: React.FC<PersonalizationModalProps> = ({
    visible,
    onGetStarted,
    onSkip,
}) => {
    const { theme } = useTheme();

    const styles = StyleSheet.create({
        overlay: {
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.3)',
            justifyContent: 'flex-end',
            ...Platform.select({
                web: {
                    backdropFilter: 'blur(4px)',
                },
            }),
        },
        modalContent: {
            backgroundColor: theme.colors.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            padding: 24,
            alignItems: 'center',
            ...Platform.select({
                web: {
                    boxShadow: '0px -4px 12px rgba(0, 0, 0, 0.1)',
                },
                default: {
                    elevation: 5,
                    shadowColor: theme.colors.black,
                    shadowOffset: {
                        width: 0,
                        height: -2,
                    },
                    shadowOpacity: 0.25,
                    shadowRadius: 3.84,
                },
            }),
        },
        icon: {
            width: 80,
            height: 80,
            marginBottom: 24,
        },
        title: {
            fontSize: 16,
            fontFamily: 'Poppins',
            color: theme.colors.text,
            textAlign: 'center',
            lineHeight: 24,
            marginBottom: 32,
            paddingHorizontal: 24,
        },
        getStartedButton: {
            backgroundColor: theme.colors.primary,
            borderRadius: theme.borderRadius.full,
            paddingVertical: 16,
            fontWeight: "600",
            paddingHorizontal: 32,
            width: '100%',
            marginBottom: 16,
        },
        getStartedText: {
            color: theme.colors.white,
            fontSize: 16,
            fontFamily: 'Poppins',
            textAlign: 'center',
            fontWeight: '500',
            lineHeight: 24,
        },
        skipButton: {
            paddingVertical: 8,
        },
        skipText: {
            color: theme.colors.primary,
            fontSize: 14,
            fontFamily: 'Poppins',
            textAlign: 'center',
            fontWeight: '500',
            lineHeight: 20,
        },
    });

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            statusBarTranslucent
        >
            <View style={styles.overlay}>
                <View style={styles.modalContent}>
                    <Image
                        source={require('@/assets/icons/honeymoons.gif')}
                        style={styles.icon}
                        resizeMode="contain"
                    />
                    <Text style={styles.title}>
                        Let's personalize your experience by understanding your health goals and preferences
                    </Text>
                    <TouchableOpacity style={styles.getStartedButton} onPress={onGetStarted}>
                        <Text style={styles.getStartedText}>Get Started</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.skipButton} onPress={onSkip}>
                        <Text style={styles.skipText}>Skip for now</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};