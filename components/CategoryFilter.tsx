import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
// Import individual icons from react-native-vector-icons
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const CategoryFilter = ({ onCategoryChange }) => {
    // List of available categories
    const categories = [
        { id: 'all', name: 'All Deals', icon: null, selected: true },
        { id: 'fitness', name: 'Fitness', icon: 'dumbbell', selected: false },
        { id: 'nutrition', name: 'Healthy Nutrition', icon: 'utensils', selected: false },
        { id: 'diagnostics', name: 'Diagnostics', icon: 'stethoscope', selected: false },
        { id: 'spa', name: 'Spa', icon: 'spa', selected: false },
    ];

    // State to keep track of selected category
    const [selectedCategory, setSelectedCategory] = useState('all');

    // Handler for category selection
    const handleCategorySelect = (categoryId) => {
        setSelectedCategory(categoryId);
        if (onCategoryChange) {
            onCategoryChange(categoryId);
        }
    };

    // Helper function to render the appropriate icon
    const renderIcon = (iconName, isSelected) => {
        const iconColor = isSelected ? '#FFFFFF' : '#3B82F6';
        const iconSize = 20;

        switch (iconName) {
            case 'dumbbell':
                return <FontAwesome5 name="dumbbell" size={iconSize} color={iconColor} />;
            case 'utensils':
                return <FontAwesome5 name="utensils" size={iconSize} color={iconColor} />;
            case 'stethoscope':
                return <FontAwesome5 name="stethoscope" size={iconSize} color={iconColor} />;
            case 'spa':
                return <MaterialCommunityIcons name="spa" size={iconSize} color={iconColor} />;
            default:
                return null;
        }
    };

    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.scrollContainer}
        >
            {categories.map((category) => {
                const isSelected = category.id === selectedCategory;
                return (
                    <TouchableOpacity
                        key={category.id}
                        style={[
                            styles.categoryButton,
                            isSelected ? styles.selectedButton : styles.unselectedButton
                        ]}
                        onPress={() => handleCategorySelect(category.id)}
                    >
                        {category.icon && (
                            <View style={styles.iconContainer}>
                                {renderIcon(category.icon, isSelected)}
                            </View>
                        )}
                        <Text style={[
                            styles.categoryText,
                            isSelected ? styles.selectedText : styles.unselectedText
                        ]}>
                            {category.name}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    scrollContainer: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        gap: 12,
    },
    categoryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 50,
        paddingHorizontal: 16,
        paddingVertical: 10,
        marginRight: 8,
        borderWidth: 1,
    },
    selectedButton: {
        backgroundColor: '#3B82F6',
        borderColor: '#3B82F6',
    },
    unselectedButton: {
        backgroundColor: 'white',
        borderColor: '#3B82F6',
    },
    iconContainer: {
        marginRight: 8,
    },
    categoryText: {
        fontSize: 14,
        fontWeight: '500',
    },
    selectedText: {
        color: 'white',
    },
    unselectedText: {
        color: '#3B82F6',
    },
});

export default CategoryFilter;