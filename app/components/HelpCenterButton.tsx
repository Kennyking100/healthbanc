import React, { useState } from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import HelpCenter from './HelpCenter';

export default function HelpCenterButton() {
    const [isHelpCenterVisible, setIsHelpCenterVisible] = useState(false);

    return (
        <>
            <TouchableOpacity
                style={styles.button}
                onPress={() => setIsHelpCenterVisible(true)}
            >
                <Text style={styles.buttonText}>Help Center</Text>
            </TouchableOpacity>

            <HelpCenter
                isVisible={isHelpCenterVisible}
                onClose={() => setIsHelpCenterVisible(false)}
            />
        </>
    );
}

const styles = StyleSheet.create({
    button: {
        backgroundColor: '#007AFF',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
}); 