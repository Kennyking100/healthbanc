import React, { useEffect } from 'react';
import { View, StyleSheet, Modal, TouchableOpacity, Text, SafeAreaView, Alert, Linking } from 'react-native';
import * as WebBrowser from 'expo-web-browser';

interface HelpCenterProps {
    isVisible: boolean;
    onClose: () => void;
}

export default function HelpCenter({ isVisible, onClose }: HelpCenterProps) {
    useEffect(() => {
        if (isVisible) {
            openChat();
        }
    }, [isVisible]);

    const openChat = async () => {
        try {
            const result = await WebBrowser.openBrowserAsync(
                'https://tawk.to/chat/67bee625dd361d191548fc1d/1il0r617v'
            );
            console.log('WebBrowser Result:', result);
            onClose();
        } catch (error) {
            console.error('Failed to open chat:', error);
            Alert.alert(
                'Chat Unavailable',
                'Unable to open the support chat. Please try again later.',
                [{ text: 'OK', onPress: onClose }]
            );
        }
    };

    return (
        <Modal
            visible={isVisible}
            animationType="slide"
            presentationStyle="fullScreen"
            onRequestClose={onClose}
        >
            <SafeAreaView style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                        <Text style={styles.closeButtonText}>Close</Text>
                    </TouchableOpacity>
                </View>
                <View style={styles.content}>
                    <Text style={styles.title}>Help Center</Text>
                    <Text style={styles.description}>
                        Our support team is here to help you. Opening chat in a secure browser window...
                    </Text>
                    <TouchableOpacity style={styles.retryButton} onPress={openChat}>
                        <Text style={styles.retryButtonText}>Open Chat</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        height: 50,
        backgroundColor: '#f8f8f8',
        borderBottomWidth: 1,
        borderBottomColor: '#ddd',
        justifyContent: 'center',
        paddingHorizontal: 10,
    },
    closeButton: {
        padding: 10,
    },
    closeButtonText: {
        fontSize: 16,
        color: '#007AFF',
    },
    content: {
        flex: 1,
        padding: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        fontSize: 24,
        fontWeight: '600',
        marginBottom: 16,
        color: '#333',
    },
    description: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
        marginBottom: 24,
    },
    retryButton: {
        backgroundColor: '#007AFF',
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 8,
    },
    retryButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
});
