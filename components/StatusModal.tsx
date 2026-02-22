import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    ActivityIndicator,
    Platform,
    TouchableOpacity,
    TouchableWithoutFeedback
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface StatusModalProps {
    visible: boolean;
    message?: string | null;
    subtitle?: string | null; // Make subtitle optional by adding '?'
    mystatus: 'loading' | 'success' | 'error'; // Define the possible states
    onClose: () => void; // Function to handle closing the modal
    extraButton?: React.ReactNode; // Optional extra button
}

export function StatusModal({ visible, message, subtitle, mystatus, onClose, extraButton }: StatusModalProps) {

    const getIcon = () => {
        switch (mystatus) {
            case 'loading':
                return <ActivityIndicator size="large" color="#0F4BFF" style={styles.icon} />;
            case 'success':
                return <MaterialCommunityIcons name="check-circle-outline" size={40} color="#34A853" />;
            case 'error':
                return <MaterialCommunityIcons name="alert-circle-outline" size={40} color="#FF3B30" />;
            default:
                return null;
        }
    };

    const getMessage = () => {
        switch (mystatus) {
            case 'loading':
                return message || 'Processing your request...';
            case 'success':
                return message || 'Action completed successfully!';
            case 'error':
                return message || 'Something went wrong. Please try again.';
            default:
                return null;
        }
    };

    return (
        <>
            <Modal
                visible={visible}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={onClose}
            >
                <TouchableWithoutFeedback onPress={onClose}>
                    <View style={{ flex: 1 }}>
                        <View style={styles.overlay}>
                            <View style={styles.modalContent}>
                                <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                                    <MaterialCommunityIcons name="close" size={20} color="#000" />
                                </TouchableOpacity>
                                {getIcon()}
                                <Text style={styles.title}>{getMessage()}</Text>
                                <Text style={styles.subtitle}>{subtitle}</Text>
                                {extraButton}

                            </View>
                        </View>
                    </View>
                </TouchableWithoutFeedback>
            </Modal>

        </>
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
    icon: {
        marginBottom: 16,
    },
    title: {
        fontSize: 20,
        fontFamily: 'Poppins-SemiBold',
        color: '#141414',
        marginBottom: 8,
        paddingHorizontal: 16,
        paddingVertical: 12,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        color: '#666666',
        textAlign: 'center',
    },
    closeButton: {
        position: 'absolute',
        top: 10,
        right: 10,
        backgroundColor: 'rgba(0, 0, 0, 0.1)',
        borderRadius: 50,
        padding: 6,
    },
});
