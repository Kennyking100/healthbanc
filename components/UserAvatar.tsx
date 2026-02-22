import React from 'react';
import { View, Image, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import Icon from 'react-native-vector-icons/Feather';

interface UserAvatarProps {
    imageUrl?: string;
    gender?: string;
    fullName?: string;
    size?: number;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
    imageUrl,
    gender,
    fullName,
    size = 48
}) => {

    const { theme } = useTheme();

    const getInitials = (name?: string) => {
        if (!name || typeof name !== 'string') return '';
        return name
            .split(' ')
            .map(part => part[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
    };

    const styles = StyleSheet.create({
        container: {
            width: size,
            height: size,
            borderRadius: size / 2,
            overflow: 'hidden',
            backgroundColor: theme.colors.primary,
            justifyContent: 'center',
            alignItems: 'center'
        },
        image: {
            width: size,
            height: size,
            borderRadius: size / 2,
        },
        initialsText: {
            color: theme.colors.white,
            fontSize: size * 0.4,
            fontFamily: 'Poppins-SemiBold',
        }
    });

    if (imageUrl) {
        return (
            <View style={styles.container}>
                <Image
                    source={{ uri: imageUrl }}
                    style={styles.image}
                    defaultSource={require('@/assets/icons/male.png')}
                />
            </View>
        );
    }

    if (gender) {
        return (
            <View style={styles.container}>
                <Image
                    source={gender === '0'
                        ? require('@/assets/icons/male.png')
                        : require('@/assets/icons/female.png')
                    }
                    style={styles.image}
                />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.initialsText}>
                {getInitials(fullName)}
            </Text>
        </View>
    );
}; 