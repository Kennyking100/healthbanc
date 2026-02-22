import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

export default function AddressSelector({ selected, onSelect }) {
    return (
        <View>
            <Text style={styles.label}>Delivery Address</Text>

            {[
                { label: 'My Home', value: 'home', desc: '48A, Ayorinde close, Admiralty w...' },
                { label: 'My Office', value: 'office', desc: '48A, Ayorinde close, Admiralty w...' },
            ].map((item) => (
                <TouchableOpacity
                    key={item.value}
                    style={[styles.option, selected === item.value && styles.optionSelected]}
                    onPress={() => onSelect(item.value)}
                >
                    <View style={styles.row}>
                        <View style={[styles.radio, selected === item.value && styles.radioSelected]} />
                        <View>
                            <Text style={styles.optionTitle}>{item.label}</Text>
                            <Text style={styles.optionText}>{item.desc}</Text>
                        </View>
                    </View>
                    <MaterialIcons name="home" size={20} color="#000" />
                </TouchableOpacity>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    label: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    option: {
        flexDirection: 'row', justifyContent: 'space-between',
        backgroundColor: '#f9f9f9', borderRadius: 10,
        padding: 14, marginTop: 10,
    },
    optionSelected: { backgroundColor: '#e6f0ff', borderColor: '#1E6CFF' },
    optionTitle: { fontWeight: '600' },
    optionText: { fontSize: 12, color: '#555' },
    radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: '#888' },
    radioSelected: { borderColor: '#1E6CFF', backgroundColor: '#1E6CFF' },
});
