import { StyleSheet } from 'react-native';
import { Theme } from '@/constants/theme';

export const createThemedStyle = <T extends StyleSheet.NamedStyles<T>>(
    styleFactory: (theme: Theme) => T
) => styleFactory;

// Common style patterns that are used across the app
export const commonStyles = createThemedStyle((theme: Theme) => ({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    surface: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.borderRadius.lg,
        padding: theme.spacing.md,
    },
    text: {
        color: theme.colors.text,
        fontSize: 16,
    },
    heading: {
        color: theme.colors.textPrimary,
        fontSize: 24,
        fontFamily: 'Poppins-SemiBold',
    },
    button: {
        backgroundColor: theme.colors.primary,
        paddingVertical: theme.spacing.md,
        paddingHorizontal: theme.spacing.lg,
        borderRadius: theme.borderRadius.full,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonText: {
        color: theme.colors.white,
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
    },
    input: {
        backgroundColor: theme.colors.grayLighter,
        borderRadius: theme.borderRadius.md,
        padding: theme.spacing.md,
        color: theme.colors.text,
        fontFamily: 'Poppins-Regular',
    },
    card: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.borderRadius.lg,
        padding: theme.spacing.md,
        borderWidth: 1,
        borderColor: theme.colors.border,
    },
})); 