import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, View, ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { DesignSystem } from '../../constants/designSystem';

interface ButtonProps {
    title: string;
    onPress: () => void;
    variant?: 'primary' | 'secondary' | 'ghost' | 'destructive';
    size?: 'sm' | 'md' | 'lg';
    disabled?: boolean;
    loading?: boolean;
    icon?: keyof typeof Ionicons.glyphMap;
    iconPosition?: 'left' | 'right';
    fullWidth?: boolean;
    style?: ViewStyle;
}

export function Button({
    title,
    onPress,
    variant = 'primary',
    size = 'md',
    disabled = false,
    loading = false,
    icon,
    iconPosition = 'left',
    fullWidth = false,
    style,
}: ButtonProps) {
    const isDisabled = disabled || loading;

    const getButtonStyle = () => {
        let baseStyle = { ...DesignSystem.ComponentStyles.button.primary };

        // Get base style for variant
        if (variant === 'secondary') {
            baseStyle = { ...DesignSystem.ComponentStyles.button.secondary };
        } else if (variant === 'ghost') {
            baseStyle = { ...DesignSystem.ComponentStyles.button.ghost };
        } else if (variant === 'destructive') {
            baseStyle = { ...DesignSystem.ComponentStyles.button.primary };
            baseStyle.backgroundColor = DesignSystem.Colors.destructive;
        }

        // Size variations
        if (size === 'sm') {
            baseStyle.paddingVertical = DesignSystem.Spacing.sm;
            baseStyle.paddingHorizontal = DesignSystem.Spacing.base;
        } else if (size === 'lg') {
            baseStyle.paddingVertical = DesignSystem.Spacing.lg;
            baseStyle.paddingHorizontal = DesignSystem.Spacing['2xl'];
        }

        return baseStyle;
    };

    const getTextStyle = () => {
        const baseColor = variant === 'primary' || variant === 'destructive'
            ? DesignSystem.Colors.primaryForeground
            : DesignSystem.Colors.primary;

        const fontSize = size === 'sm'
            ? DesignSystem.Typography.sizes.sm
            : size === 'lg'
                ? DesignSystem.Typography.sizes.lg
                : DesignSystem.Typography.sizes.base;

        return {
            color: baseColor,
            fontSize,
            fontWeight: DesignSystem.Typography.weights.semibold,
        };
    };

    const renderContent = () => {
        if (loading) {
            return (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator
                        size="small"
                        color={variant === 'primary' || variant === 'destructive' ? DesignSystem.Colors.primaryForeground : DesignSystem.Colors.primary}
                    />
                    <Text style={[getTextStyle(), styles.loadingText]}>Loading...</Text>
                </View>
            );
        }

        const iconSize = size === 'sm' ? 16 : size === 'lg' ? 24 : 20;
        const iconColor = variant === 'primary' || variant === 'destructive'
            ? DesignSystem.Colors.primaryForeground
            : DesignSystem.Colors.primary;

        return (
            <View style={[styles.content, icon && styles.contentWithIcon]}>
                {icon && iconPosition === 'left' && (
                    <Ionicons
                        name={icon}
                        size={iconSize}
                        color={iconColor}
                        style={styles.iconLeft}
                    />
                )}
                <Text style={getTextStyle()}>{title}</Text>
                {icon && iconPosition === 'right' && (
                    <Ionicons
                        name={icon}
                        size={iconSize}
                        color={iconColor}
                        style={styles.iconRight}
                    />
                )}
            </View>
        );
    };

    return (
        <TouchableOpacity
            style={[
                getButtonStyle(),
                fullWidth && styles.fullWidth,
                isDisabled && styles.disabled,
                style,
            ]}
            onPress={onPress}
            disabled={isDisabled}
            activeOpacity={DesignSystem.Animations.activeOpacity}
        >
            {renderContent()}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    contentWithIcon: {
        // Additional spacing handled by icon margins
    },
    iconLeft: {
        marginRight: DesignSystem.Spacing.sm,
    },
    iconRight: {
        marginLeft: DesignSystem.Spacing.sm,
    },
    loadingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingText: {
        marginLeft: DesignSystem.Spacing.sm,
    },
    fullWidth: {
        width: '100%',
    },
    disabled: {
        opacity: DesignSystem.Animations.disabledOpacity,
    },
});

export default Button;