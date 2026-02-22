import React from 'react';
import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import CategoryIcon from './CategoryIcon';

const CategoryTab = ({ category, onPress, onCategorySelect }) => {
    return (
        <TouchableOpacity
            style={[
                styles.tab,
                category.isActive ? styles.activeTab : styles.inactiveTab
            ]}
            onPress={onCategorySelect}
        >
            <CategoryIcon name={category.icon} isActive={category.isActive} />
            <Text
                style={[
                    styles.tabText,
                    category.isActive ? styles.activeTabText : styles.inactiveTabText
                ]}
            >
                {category.name}
            </Text>
        </TouchableOpacity>
    );
};

const CategoryTabs = ({ categories, selectedCategory, onCategorySelect }) => {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.scrollViewContent}
        >
            {categories.map(category => {
                const isActive = selectedCategory === category.name;
                return (
                    <TouchableOpacity
                        key={category.id}
                        style={[styles.tab, isActive ? styles.activeTab : styles.inactiveTab]}
                        onPress={() => onCategorySelect(category.name)}
                    >
                        <CategoryIcon name={category.icon} isActive={isActive} />
                        <Text style={[styles.tabText, isActive ? styles.activeTabText : styles.inactiveTabText]}>
                            {category.name}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </ScrollView>
    );
};


const styles = StyleSheet.create({
    scrollViewContent: {
        paddingBottom: 16,
    },
    tab: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        // paddingVertical: 8,
        borderRadius: 50,
        // marginRight: 10,
        paddingVertical: 10,
        marginRight: 8,
        borderWidth: 1,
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
    activeTab: {
        backgroundColor: '#0052FF',
        borderColor: '#fff',

    },
    inactiveTab: {
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#E0E0E0',
    },
    tabText: {
        marginLeft: 8,
        fontWeight: '500',
    },
    activeTabText: {
        color: '#fff',
    },
    inactiveTabText: {
        color: '#000',
    },
});

export default CategoryTabs;