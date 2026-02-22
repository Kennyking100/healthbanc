import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, Platform, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useTheme } from '@/context/ThemeContext';

interface HeaderProps {
    title: string;
    showBackButton?: boolean;
    onBackPress?: () => void;
}

const Header: React.FC<HeaderProps> = ({ title, showBackButton = true, onBackPress }) => {
    const router = useRouter();
    const { theme, isDark } = useTheme();

    const handleBackPress = () => {
        if (onBackPress) {
            onBackPress();
        } else {
            router.back();
        }
    };

    const styles = StyleSheet.create({
        container: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingTop: Platform.OS === 'ios' ? 20 : StatusBar.currentHeight,
            paddingBottom: 10,
            paddingHorizontal: 20,
            backgroundColor: theme.colors.white,
            justifyContent: 'space-between',
        },
        backButton: {
            width: 40,
            alignItems: 'flex-start',
        },
        title: {
            fontSize: 18,
            fontWeight: '600',
            color: theme.colors.text,
            textAlign: 'center',
            flex: 1,
        },
        rightSpacer: {
            width: 40,
        },
    });

    return (
        <SafeAreaView style={{ backgroundColor: theme.colors.white }}>
            <StatusBar
                barStyle={isDark ? 'light-content' : 'dark-content'}
                backgroundColor={theme.colors.white}
                translucent
            />
            <View style={styles.container}>
                {showBackButton ? (
                    <TouchableOpacity style={styles.backButton} onPress={handleBackPress}>
                        <ChevronLeft size={24} color={theme.colors.text} />
                    </TouchableOpacity>
                ) : (
                    <View style={styles.rightSpacer} />
                )}
                <Text style={styles.title}>{title}</Text>
                <View style={styles.rightSpacer} />
            </View>
        </SafeAreaView>
    );
};

export default Header;
