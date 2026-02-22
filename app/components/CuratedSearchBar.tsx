import React from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';

interface CuratedSearchBarProps {
    value: string;
    onChange: (text: string) => void;
    placeholder?: string;
}

const CuratedSearchBar: React.FC<CuratedSearchBarProps> = ({ value, onChange, placeholder }) => {
    return (
        <View style={styles.container}>
            <Feather name="search" size={20} color="#888" style={styles.icon} />
            <TextInput
                style={styles.input}
                value={value}
                onChangeText={onChange}
                placeholder={placeholder || 'Search...'}
                placeholderTextColor="#888"
                autoCapitalize="none"
                autoCorrect={false}
                clearButtonMode="while-editing"
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 30,
        paddingHorizontal: 16,
        paddingVertical: 14,
        marginHorizontal: 24,
        borderWidth: 1,
        borderColor: '#eee',
        marginTop: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
        elevation: 4,
    },
    icon: {
        marginRight: 8,
    },
    input: {
        flex: 1,
        fontSize: 16,
        color: '#222',
    },
});

export default CuratedSearchBar; 