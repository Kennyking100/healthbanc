import { useContext } from 'react';
import { useColorScheme } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { Theme } from '@/constants/theme';

type ThemeContextType = {
    theme: Theme;
    isDark: boolean;
    toggleTheme: () => void;
};

export const useThemeHook = () => {
    const { theme, isDark, toggleTheme } = useTheme();
    const systemColorScheme = useColorScheme();

    const isSystemDark = systemColorScheme === 'dark';

    // Get a specific color from the current theme
    const getThemeColor = (colorName: keyof Theme['colors']) => {
        return theme.colors[colorName];
    };

    // Check if current theme matches system theme
    const isUsingSystemTheme = () => {
        return isDark === isSystemDark;
    };

    // Force a specific theme
    const setTheme = (dark: boolean) => {
        if (isDark !== dark) {
            toggleTheme();
        }
    };

    return {
        theme,                // The current theme object
        isDark,              // Whether dark mode is active
        toggleTheme,         // Toggle between light and dark
        getThemeColor,       // Get a specific color from theme
        isUsingSystemTheme,  // Check if using system theme
        setTheme,           // Force a specific theme
        systemTheme: systemColorScheme, // Current system theme preference
    };
}; 