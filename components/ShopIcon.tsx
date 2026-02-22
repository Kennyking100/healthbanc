import React from 'react';
import { View, StyleSheet } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';

const ShopIcon = ({ name }) => {
    const renderIcon = () => {
        switch (name) {
            case 'fitness':
                return <FontAwesome5 name="dna" size={18} color="#0052FF" />;
            default:
                return <FontAwesome5 name="dna" size={18} color="#0052FF" />;
        }
    };

    return renderIcon();
};

export default ShopIcon;