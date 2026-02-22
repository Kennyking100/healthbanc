import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';

const CategoryIcon = ({ name, isActive }) => {
    const iconColor = isActive ? '#fff' : '#0052FF';

    const renderIcon = () => {
        switch (name) {
            case 'fitness':
                return <FontAwesome5 name="dumbbell" size={18} color={iconColor} />;
            case 'nutrition':
                return <MaterialCommunityIcons name="food-fork-drink" size={18} color={iconColor} />;
            case 'diagnostics':
                return <FontAwesome5 name="stethoscope" size={18} color={iconColor} />;
            case 'spa':
                return <FontAwesome5 name="spa" size={18} color={iconColor} />;
            case 'wellness':
                return <FontAwesome5 name="leaf" size={18} color={iconColor} />;
            case 'like':
                return <FontAwesome5 name="heart" size={18} color={iconColor} />;
            case 'others':
                return <FontAwesome5 name="th-large" size={18} color={iconColor} />;
            default:
                return <Ionicons name="help-circle" size={18} color={iconColor} />;
        }
    };

    return renderIcon();
};

export default CategoryIcon;