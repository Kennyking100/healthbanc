import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

const FilterTabs = ({ options, selected, onSelect }) => {
    return (
        <View style={styles.tabContainer}>
            {options.map(option => (
                <TouchableOpacity
                    key={option}
                    style={[
                        styles.tab,
                        selected === option && styles.activeTab
                    ]}
                    onPress={() => onSelect(option)}
                >
                    <Text style={[styles.tabText, selected === option && styles.activeTabText]}>
                        {option}
                    </Text>
                </TouchableOpacity>
            ))}
        </View>
    );
};

export default FilterTabs;

const styles = StyleSheet.create({
    tabContainer: {
        flexDirection: 'row',
        backgroundColor: '#f0f0f0',
        borderRadius: 16,
        padding: 4,
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    tab: {
        paddingVertical: 8,
        paddingHorizontal: 20,
        borderRadius: 12,
    },
    activeTab: {
        backgroundColor: '#fff',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    tabText: {
        color: '#555',
        fontSize: 14,
        fontWeight: '500',
    },
    activeTabText: {
        color: '#000',
    },
});
