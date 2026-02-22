import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    Platform,
    ActivityIndicator,
} from 'react-native';

interface PersonalizationLoadingModalProps {
    visible: boolean;
}

export function PersonalizationLoadingModal({ visible }: PersonalizationLoadingModalProps) {
    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
        >
            <View style={styles.overlay}>
                <View style={styles.modalContent}>
                    <ActivityIndicator size="large" color="#4285FA" style={styles.spinner} />
                    <Text style={styles.title}>Personalising your experience</Text>
                    <Text style={styles.subtitle}>Please wait while we setup your dashboard</Text>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(186, 186, 186, 0.98)',
        justifyContent: 'center',
        alignItems: 'center',
        ...Platform.select({
            web: {
                backdropFilter: 'blur(4px)',
            },
        }),
    },
    modalContent: {
        alignItems: 'center',
        padding: 24,
        maxWidth: 320,
    },
    spinner: {
        marginBottom: 24,
    },
    title: {
        fontSize: 24,
        fontFamily: 'Poppins-SemiBold',
        color: '#141414',
        textAlign: 'center',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
        color: '#666666',
        textAlign: 'center',
    },
});