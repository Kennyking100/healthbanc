import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    ActivityIndicator,
    Platform,
} from 'react-native';

interface VerificationLoadingModalProps {
    visible: boolean;
    message?: string | null;  // Make message optional by adding '?'
}

export function VerificationLoadingModal({ visible, message }: VerificationLoadingModalProps) {
    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
        >
            <View style={styles.overlay}>
                <View style={styles.modalContent}>
                    <ActivityIndicator size="large" color="#34A853" style={styles.spinner} />
                    {message ? (
                        <Text style={styles.subtitle}>{message}</Text>
                    ) : (
                        <>
                            <Text style={styles.title}>Verifying your email</Text>
                            <Text style={styles.subtitle}>Please wait while we verify your email</Text>
                        </>
                    )}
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
        borderRadius: 16,
        padding: 24,
        width: '90%',
        maxWidth: 320,
        alignItems: 'center',
        ...Platform.select({
            web: {
                boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.1)',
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
    spinner: {
        marginBottom: 16,
    },
    title: {
        fontSize: 20,
        fontFamily: 'Poppins-SemiBold',
        color: '#141414',
        marginBottom: 8,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        color: '#666666',
        textAlign: 'center',
    },
});
