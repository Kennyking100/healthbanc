import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { NIGERIAN_STATES } from '../constants/states';

type Props = {
    selectedState: string;
    onValueChange: (value: string) => void;
};

const CustomStatePicker: React.FC<Props> = ({ selectedState, onValueChange }) => {
    return (
        <Picker
            selectedValue={selectedState}
            onValueChange={onValueChange}
            style={styles.picker}
        >
            <Picker.Item label="Select a state" value="" color="gray" />
            {NIGERIAN_STATES.map((state) => (
                <Picker.Item key={state} label={state} value={state} color="black" />
            ))}
        </Picker>
    );
};

const styles = StyleSheet.create({
    container: { marginBottom: 20 },
    label: { fontSize: 16, marginBottom: 8 },
    picker: {
        height: 50,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#fff',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#e8f2fe',
        padding: 16,
    }
});

export default CustomStatePicker;
