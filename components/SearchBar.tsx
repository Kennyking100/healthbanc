import React, { useState, useCallback, useRef, useEffect } from 'react';
import { View, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import FilterModal from './FilterModal';
import { useTheme } from '@/context/ThemeContext';

interface SearchBarProps {
    onSearch?: (query: string) => void;
    onApplyFilters?: (filters: any) => void;
    debounceTime?: number;
    minSearchLength?: number;
    resetKey?: number; // Use this to force reset of search input
}

const SearchBar: React.FC<SearchBarProps> = ({
    onSearch,
    onApplyFilters,
    debounceTime = 500,
    minSearchLength = 4,
    resetKey
}) => {
    const [isFilterVisible, setIsFilterVisible] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const { theme } = useTheme();
    const colors = theme.colors;

    const handleSearchInput = useCallback((text: string) => {
        console.log('🔎 SearchBar.input', { text });
        setSearchTerm(text);

        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }

        // If empty string, trigger search immediately
        if (text.trim() === '') {
            console.log('🔎 SearchBar.trigger(empty)');
            onSearch && onSearch('');
            return;
        }

        // Don't search if below minimum length
        if (text.length < minSearchLength) {
            return;
        }

        // Debounce the search
        console.log('🔎 SearchBar.schedule', { debounceTime, text });
        searchTimeoutRef.current = setTimeout(() => {
            console.log('🔎 SearchBar.fire', { text });
            onSearch && onSearch(text);
        }, debounceTime);
    }, [debounceTime, minSearchLength, onSearch]);

    const handleApplyFilters = useCallback((filters: any) => {
        if (onApplyFilters) {
            onApplyFilters(filters);
        }
        setIsFilterVisible(false);
    }, [onApplyFilters]);

    // Listen for resetKey changes to clear search
    useEffect(() => {
        if (resetKey && resetKey > 0) {
            console.log('🔍 SearchBar: Resetting search input, resetKey:', resetKey);
            setSearchTerm('');
            onSearch && onSearch('');
        }
    }, [resetKey, onSearch]);

    // Cleanup timeout on unmount
    useEffect(() => {
        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
                searchTimeoutRef.current = null;
            }
        };
    }, []);

    return (
        <>
            <View style={[styles.searchContainer, { backgroundColor: colors.surface }]}>
                <Ionicons name="search" size={20} color="#888" style={styles.searchIcon} />
                <TextInput
                    style={styles.input}
                    placeholder={`Search ...`}
                    placeholderTextColor="#888"
                    onChangeText={handleSearchInput}
                    value={searchTerm}
                />
                <TouchableOpacity onPress={() => setIsFilterVisible(true)}>
                    <Ionicons name="filter" size={20} color="#888" />
                </TouchableOpacity>
            </View>

            <FilterModal
                visible={isFilterVisible}
                onClose={() => setIsFilterVisible(false)}
                onApplyFilters={handleApplyFilters}
            />
        </>
    );
};

const styles = StyleSheet.create({
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f5f5f5',
        borderRadius: 25,
        paddingHorizontal: 15,
        marginVertical: 16,
        height: 46,
        // Shadow for iOS
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.13,
        shadowRadius: 2,
        // Elevation for Android
        elevation: 2,
    },
    searchIcon: {
        marginRight: 10,
    },
    input: {
        flex: 1,
        fontSize: 16,
        color: '#333',
        height: '100%',
    },
});

export default SearchBar;