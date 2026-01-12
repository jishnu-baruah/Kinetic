import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { DesignSystem } from '../../constants/designSystem';

interface StatusCardProps {
    title: string;
    value: string | number;
    subtitle?: string;
    icon?: keyof typeof Ionicons.glyphMap;
    color?: 'primary' | 'accent' | 'success' | 'warning';
    onPress?: () => void;
}

const colorMap = {
    primary: DesignSystem.Colors.primary,
    accent: DesignSystem.Colors.accent,
    success: DesignSystem.Colors.success,
    warning: DesignSystem.Colors.warning,
};

export function StatusCard({
    title,
    value,
    subtitle,
    icon,
    color = 'primary',
    onPress,
}: StatusCardProps) {
    const cardColor = colorMap[color];
    const Component = onPress ? TouchableOpacity : View;

    return (
        <Component
            style={[styles.container, onPress && styles.pressable]}
            onPress={onPress}
            activeOpacity={onPress ? DesignSystem.Animations.activeOpacity : 1}
        >
            <View style={styles.content}>
                {icon && (
                    <View style={[styles.iconContainer, { backgroundColor: cardColor + '20' }]}>
                        <Ionicons name={icon} size={24} color={cardColor} />
                    </View>
                )}
                <View style={styles.textContainer}>
                    <Text style={styles.title}>{title}</Text>
                    <Text style={[styles.value, { color: cardColor }]}>{value}</Text>
                    {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
                </View>
            </View>
        </Component>
    );
}

const styles = StyleSheet.create({
    container: {
        ...DesignSystem.ComponentStyles.card,
    },
    pressable: {
        opacity: 1,
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: DesignSystem.Spacing.md,
    },
    textContainer: {
        flex: 1,
    },
    title: {
        fontSize: DesignSystem.Typography.sizes.sm,
        color: DesignSystem.Colors.gray[400],
        marginBottom: DesignSystem.Spacing.xs,
        fontWeight: DesignSystem.Typography.weights.normal,
    },
    value: {
        fontSize: DesignSystem.Typography.sizes['2xl'],
        fontWeight: DesignSystem.Typography.weights.bold,
        marginBottom: 2,
    },
    subtitle: {
        fontSize: DesignSystem.Typography.sizes.xs,
        color: DesignSystem.Colors.gray[500],
    },
});

export default StatusCard;