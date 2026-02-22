import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, ScrollView, KeyboardAvoidingView } from 'react-native';
import { Feather } from '@expo/vector-icons';

interface SessionData {
    messages: any[];
    title: string;
    lastActivity: number;
}

interface SessionsModalProps {
    visible: boolean;
    onClose: () => void;
    sessions: { [key: string]: SessionData | any[] };
    onSelect: (sessionId: string) => void;
}

const SessionsModal: React.FC<SessionsModalProps> = ({ visible, onClose, sessions, onSelect }) => {
    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.modal}>

                    <View style={styles.header}>
                        <Text style={styles.title}>Sessions</Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <Feather name="x" size={24} color="#222" />
                        </TouchableOpacity>
                    </View>
                    <ScrollView contentContainerStyle={styles.sessionsList}>
                        {Object.keys(sessions).length === 0 && (
                            <Text style={styles.emptyText}>No sessions yet.</Text>
                        )}
                        {Object.keys(sessions).map((id, idx) => {
                            const session = sessions[id];
                            let title = 'Session';
                            let timeAgo = '';

                            if (session && typeof session === 'object' && 'title' in session) {
                                const sessionData = session as SessionData;
                                title = sessionData.title;
                                const lastActivity = new Date(sessionData.lastActivity);
                                const now = new Date();
                                const diffHours = Math.floor((now.getTime() - lastActivity.getTime()) / (1000 * 60 * 60));
                                timeAgo = diffHours === 0 ? 'Just now' : `${diffHours}h ago`;
                            }

                            return (
                                <TouchableOpacity
                                    key={id}
                                    style={styles.sessionBtn}
                                    onPress={() => onSelect(id)}
                                >
                                    <Feather name="message-circle" size={18} color="#1769FF" style={{ marginRight: 10 }} />
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.sessionText}>{title}</Text>
                                        {timeAgo && <Text style={styles.timeText}>{timeAgo}</Text>}
                                    </View>
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.25)',
        justifyContent: 'flex-end',
        alignItems: 'flex-end',
    },
    modal: {
        width: '80%',
        maxWidth: 340,
        height: '95%',
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderBottomLeftRadius: 24,
        paddingTop: 24,
        paddingHorizontal: 20,
        shadowColor: '#000',
        shadowOffset: { width: -2, height: 0 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 8,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 18,
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: '#222',
    },
    closeBtn: {
        padding: 6,
    },
    sessionsList: {
        paddingBottom: 40,
    },
    sessionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    sessionText: {
        fontSize: 16,
        color: '#1769FF',
        fontWeight: '500',
    },
    timeText: {
        fontSize: 12,
        color: '#999',
        marginTop: 2,
    },
    emptyText: {
        color: '#888',
        fontSize: 16,
        textAlign: 'center',
        marginTop: 40,
    },
});

export default SessionsModal; 