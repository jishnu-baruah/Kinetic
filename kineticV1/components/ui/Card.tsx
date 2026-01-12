import { View, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { DesignSystem } from '../../constants/designSystem';

interface CardProps {
    children: React.ReactNode;
    onPress?: () => void;
    variant?: 'default' | 'elevated' | 'outlined';
    padding?: 'none' | 'sm' | 'md' | 'lg';
    style?: ViewStyle;
}

export function Card({
    children,
    onPress,
    variant = 'default',
    padding = 'md',
    style,
}: CardProps) {
    const Component = onPress ? TouchableOpacity : View;

    const getCardStyle = () => {
        const baseStyle = { ...DesignSystem.ComponentStyles.card };

        // Variant styles
        if (variant === 'elevated') {
            baseStyle.shadowOpacity = 0.15;
            baseStyle.elevation = 4;
        } else if (variant === 'outlined') {
            baseStyle.borderWidth = 2;
            baseStyle.shadowOpacity = 0;
            baseStyle.elevation = 0;
        }

        // Padding variations
        if (padding === 'none') {
            baseStyle.padding = 0;
        } else if (padding === 'sm') {
            baseStyle.padding = DesignSystem.Spacing.md;
        } else if (padding === 'lg') {
            baseStyle.padding = DesignSystem.Spacing.xl;
        }

        return baseStyle;
    };

    return (
        <Component
            style={[getCardStyle(), style]}
            onPress={onPress}
            activeOpacity={onPress ? DesignSystem.Animations.activeOpacity : 1}
        >
            {children}
        </Component>
    );
}

const styles = StyleSheet.create({
    // Additional styles if needed
});

export default Card;