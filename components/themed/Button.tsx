import React from 'react';
import {
    TouchableOpacity,
    Text,
    StyleSheet,
    TouchableOpacityProps,
    ActivityIndicator,
} from 'react-native';
import { useThemeHook } from '@/hooks/useThemeHook';

interface ButtonProps extends TouchableOpacityProps {
    variant?: 'primary' | 'secondary' | 'outline';
    size?: 'small' | 'medium' | 'large';
    loading?: boolean;
    children: React.ReactNode;
}

export const Button = ({
    variant = 'primary',
    size = 'medium',
    loading = false,
    children,
    style,
    disabled,
    ...props
}: ButtonProps) => {
    const { theme } = useThemeHook();

    const getVariantStyles = () => {
        switch (variant) {
            case 'secondary':
                return {
                    backgroundColor: theme.colors.secondary,
                    borderWidth: 0,
                };
            case 'outline':
                return {
                    backgroundColor: 'transparent',
                    borderWidth: 1,
                    borderColor: theme.colors.primary,
                };
            default:
                return {
                    backgroundColor: theme.colors.primary,
                    borderWidth: 0,
                };
        }
    };

    const getSizeStyles = () => {
        switch (size) {
            case 'small':
                return {
                    paddingVertical: theme.spacing.sm,
                    paddingHorizontal: theme.spacing.md,
                };
            case 'large':
                return {
                    paddingVertical: theme.spacing.lg,
                    paddingHorizontal: theme.spacing.xl,
                };
            default:
                return {
                    paddingVertical: theme.spacing.md,
                    paddingHorizontal: theme.spacing.lg,
                };
        }
    };

    const getTextColor = () => {
        if (disabled) return theme.colors.grayLight;
        if (variant === 'outline') return theme.colors.primary;
        return theme.colors.white;
    };

    const styles = StyleSheet.create({
        button: {
            ...getVariantStyles(),
            ...getSizeStyles(),
            borderRadius: theme.borderRadius.full,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: disabled ? 0.6 : 1,
        },
        text: {
            color: getTextColor(),
            fontSize: size === 'small' ? 14 : 16,
            fontFamily: 'Poppins-Medium',
        },
    });

    return (
        <TouchableOpacity
            style={[styles.button, style]}
            disabled={disabled || loading}
            {...props}
        >
            {loading ? (
                <ActivityIndicator color={getTextColor()} />
            ) : (
                <Text style={styles.text}>{children}</Text>
            )}
        </TouchableOpacity>
    );
}; 