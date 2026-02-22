import React from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';

export default function NotesInput({ value, onChange }) {
    return (
        <View>
            <Text style={styles.label}>Add Notes (Optional)</Text>
            <TextInput
                placeholder="Anything you would like us to know?"
                multiline
                style={styles.input}
                value={value}
                onChangeText={onChange}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    label: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
    input: {
        borderColor: '#ddd', borderWidth: 1, borderRadius: 8,
        paddingHorizontal: 12, paddingVertical: 10, minHeight: 80,
        textAlignVertical: 'top',
    },
});
