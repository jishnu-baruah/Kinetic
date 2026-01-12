import { useState } from 'react';
import { TextInput, View, Text, StyleSheet, TextInputProps } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { DesignSystem } from '../../constants/designSystem';

interface InputProps extends Omit<TextInputProps, 'style'> {
    label?: string;
    error?: string;
    helperText?: string;
    leftIcon?: keyof typeof Ionicons.glyphMap;
    rightIcon?: keyof typeof Ionicons.glyphMap;
    onRightIconPress?: () => void;
    variant?: 'default' | 'filled' | 'outlined';
    size?: 'sm' | 'md' | 'lg';
}

export function Input({
    label,
    error,
    helperText,
    leftIcon,
    rightIcon,
    onRightIconPress,
    variant = 'default',
    size = 'md',
    ...textInputProps
}: InputProps) {
    const [isFocused, setIsFocused] = useState(false);

    const getInputStyle = () => {
        const baseStyle = { ...DesignSystem.ComponentStyles.input };

        // Size variations
        if (size === 'sm') {
            baseStyle.paddingVertical = DesignSystem.Spacing.sm;
            baseStyle.fontSize = DesignSystem.Typography.sizes.sm;
        } else if (size === 'lg') {
            baseStyle.paddingVertical = DesignSystem.Spacing.lg;
            baseStyle.fontSize = DesignSystem.Typography.sizes.lg;
        }

        // Variant styles
        if (variant === 'filled') {
            baseStyle.backgroundColor = DesignSystem.Colors.gray[800];
            baseStyle.borderWidth = 0;
        } else if (variant === 'outlined') {
            baseStyle.backgroundColor = 'transparent';
            baseStyle.borderWidth = 2;
        }

        // Focus state
        if (isFocused) {
            baseStyle.borderColor = DesignSystem.Colors.primary;
        }

        // Error state
        if (error) {
            baseStyle.borderColor = DesignSystem.Colors.destructive;
        }

        return baseStyle;
    };

    const getIconSize = () => {
        switch (size) {
            case 'sm':
                return 16;
            case 'lg':
                return 24;
            default:
                return 20;
        }
    };

    return (
        <View style={styles.container}>
            {label && (
                <Text style={[styles.label, error && styles.labelError]}>
                    {label}
                </Text>
            )}
            <View style={[styles.inputContainer, getInputStyle()]}>
                {leftIcon && (
                    <Ionicons
                        name={leftIcon}
                        size={getIconSize()}
                        color={DesignSystem.Colors.gray[400]}
                        style={styles.leftIcon}
                    />
                )}
                <TextInput
                    {...textInputProps}
                    style={[
                        styles.input,
                        leftIcon && styles.inputWithLeftIcon,
                        rightIcon && styles.inputWithRightIcon,
                    ]}
                    placeholderTextColor={DesignSystem.Colors.gray[500]}
                    onFocus={(e) => {
                        setIsFocused(true);
                        textInputProps.onFocus?.(e);
                    }}
                    onBlur={(e) => {
                        setIsFocused(false);
                        textInputProps.onBlur?.(e);
                    }}
                />
                {rightIcon && (
                    <Ionicons
                        name={rightIcon}
                        size={getIconSize()}
                        color={DesignSystem.Colors.gray[400]}
                        style={styles.rightIcon}
                        onPress={onRightIconPress}
                    />
                )}
            </View>
            {(error || helperText) && (
                <Text style={[styles.helperText, error && styles.errorText]}>
                    {error || helperText}
                </Text>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginBottom: DesignSystem.Spacing.base,
    },
    label: {
        fontSize: DesignSystem.Typography.sizes.sm,
        fontWeight: DesignSystem.Typography.weights.medium,
        color: DesignSystem.Colors.foreground,
        marginBottom: DesignSystem.Spacing.sm,
    },
    labelError: {
        color: DesignSystem.Colors.destructive,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    input: {
        flex: 1,
        color: DesignSystem.Colors.foreground,
        fontSize: DesignSystem.Typography.sizes.base,
    },
    inputWithLeftIcon: {
        marginLeft: DesignSystem.Spacing.sm,
    },
    inputWithRightIcon: {
        marginRight: DesignSystem.Spacing.sm,
    },
    leftIcon: {
        marginLeft: DesignSystem.Spacing.sm,
    },
    rightIcon: {
        marginRight: DesignSystem.Spacing.sm,
    },
    helperText: {
        fontSize: DesignSystem.Typography.sizes.xs,
        color: DesignSystem.Colors.gray[500],
        marginTop: DesignSystem.Spacing.xs,
    },
    errorText: {
        color: DesignSystem.Colors.destructive,
    },
});

export default Input;