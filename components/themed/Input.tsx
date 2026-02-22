import React from 'react';
import {
    TextInput,
    TextInputProps,
    StyleSheet,
    View,
    Text,
    ViewStyle,
} from 'react-native';
import { useThemeHook } from '@/hooks/useThemeHook';

interface InputProps extends TextInputProps {
    label?: string;
    error?: string;
    containerStyle?: ViewStyle;
}

export const Input = ({
    label,
    error,
    style,
    containerStyle,
    ...props
}: InputProps) => {
    const { theme } = useThemeHook();

    const styles = StyleSheet.create({
        container: {
            marginBottom: theme.spacing.md,
        },
        label: {
            fontSize: 16,
            fontFamily: 'Poppins-Medium',
            color: theme.colors.text,
            marginBottom: theme.spacing.xs,
        },
        input: {
            backgroundColor: theme.colors.grayLighter,
            borderRadius: theme.borderRadius.md,
            padding: theme.spacing.md,
            fontSize: 16,
            fontFamily: 'Poppins-Regular',
            color: theme.colors.text,
            borderWidth: 1,
            borderColor: error ? theme.colors.error : theme.colors.border,
        },
        error: {
            color: theme.colors.error,
            fontSize: 12,
            marginTop: theme.spacing.xs,
            fontFamily: 'Poppins-Regular',
        },
    });

    return (
        <View style={[styles.container, containerStyle]}>
            {label && <Text style={styles.label}>{label}</Text>}
            <TextInput
                style={[styles.input, style]}
                placeholderTextColor={theme.colors.grayDark}
                {...props}
            />
            {error && <Text style={styles.error}>{error}</Text>}
        </View>
    );
}; 