import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface NotificationModalProps {
    visible: boolean;
    notification: { title?: string; body?: string } | null;
    onClose: () => void;
}

const NotificationModal: React.FC<NotificationModalProps> = ({ visible, notification, onClose }) => {
    if (!notification) return null;
    return (
        <Modal visible={visible} transparent animationType="slide">
            <View style={styles.overlay}>
                <View style={styles.modal}>
                    <Text style={styles.title}>{notification.title}</Text>
                    <Text style={styles.body}>{notification.body}</Text>
                    <TouchableOpacity onPress={onClose} style={styles.button}>
                        <Text style={styles.buttonText}>Dismiss</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
    modal: { backgroundColor: '#fff', borderRadius: 12, padding: 24, width: 300, alignItems: 'center' },
    title: { fontSize: 18, fontWeight: 'bold', marginBottom: 8 },
    body: { fontSize: 16, marginBottom: 16 },
    button: { backgroundColor: '#007AFF', borderRadius: 8, padding: 10, marginTop: 8 },
    buttonText: { color: '#fff', fontWeight: 'bold' }
});

export default NotificationModal; 