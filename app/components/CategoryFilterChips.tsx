import React from 'react';
import { ScrollView, Text, TouchableOpacity, StyleSheet } from 'react-native';
import CategoryIcon from '@/components/CategoryIcon';

interface Category {
    name: string;
    icon: string;
}

interface CategoryFilterChipsProps {
    categories: Category[];
    selectedCategory: string | null;
    onSelect: (category: string) => void;
}

const CategoryFilterChips: React.FC<CategoryFilterChipsProps> = ({ categories, selectedCategory, onSelect }) => {
    return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scrollView}>
            {categories.map((cat) => {
                const isActive = selectedCategory === cat.name;
                return (
                    <TouchableOpacity
                        key={cat.name}
                        style={[styles.chip, isActive ? styles.chipSelected : styles.chipUnselected]}
                        onPress={() => onSelect(cat.name)}
                        activeOpacity={0.8}
                    >
                        <CategoryIcon name={cat.icon} isActive={isActive} />
                        <Text style={[styles.chipText, isActive ? styles.chipTextSelected : styles.chipTextUnselected]}>{cat.name}</Text>
                    </TouchableOpacity>
                );
            })}
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    scrollView: {
        marginVertical: 16,
        paddingHorizontal: 24,
    },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 20,
        paddingHorizontal: 18,
        paddingVertical: 10,
        marginRight: 12,
        borderWidth: 1,
    },
    chipSelected: {
        backgroundColor: '#0F4BFF',
        borderColor: '#0F4BFF',
    },
    chipUnselected: {
        backgroundColor: '#fff',
        borderColor: '#0F4BFF',
    },
    chipText: {
        fontWeight: '600',
        fontSize: 16,
        marginLeft: 8,
    },
    chipTextSelected: {
        color: '#fff',
    },
    chipTextUnselected: {
        color: '#0F4BFF',
    },
});

export default CategoryFilterChips; 