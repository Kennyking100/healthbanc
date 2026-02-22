import React from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';

export default function PhoneInput({ value, onChange }) {
    return (
        <View>
            <Text style={styles.label}>Phone Number</Text>
            <View style={styles.phoneRow}>
                <View style={styles.flagBox}>
                    <View style={styles.flag} />
                </View>
                <TextInput
                    placeholder="+234 08140192982"
                    keyboardType="phone-pad"
                    style={styles.input}
                    value={value}
                    onChangeText={onChange}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    label: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
    phoneRow: {
        flexDirection: 'row', alignItems: 'center',
        borderColor: '#ddd', borderWidth: 1,
        borderRadius: 8, overflow: 'hidden',
    },
    flagBox: {
        width: 50, alignItems: 'center',
        justifyContent: 'center', backgroundColor: '#e6fff0',
    },
    flag: { width: 8, height: 20, backgroundColor: 'green' },
    input: { flex: 1, paddingHorizontal: 10, height: 44 },
});
