import { View, Text, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { DesignSystem } from '../../constants/designSystem';

interface StatusIndicatorProps {
    status: 'connected' | 'connecting' | 'disconnected' | 'recording' | 'calibrating';
    label?: string;
    variant?: 'dot' | 'pill' | 'badge';
    size?: 'sm' | 'md' | 'lg';
}

export function StatusIndicator({
    status,
    label,
    variant = 'dot',
    size = 'md',
}: StatusIndicatorProps) {
    const getStatusColor = () => {
        return DesignSystem.Colors.status[status];
    };

    const getStatusIcon = () => {
        switch (status) {
            case 'connected':
                return 'checkmark-circle';
            case 'connecting':
                return 'time';
            case 'disconnected':
                return 'close-circle';
            case 'recording':
                return 'radio-button-on';
            case 'calibrating':
                return 'sync';
            default:
                return 'help-circle';
        }
    };

    const getStatusText = () => {
        if (label) return label;

        switch (status) {
            case 'connected':
                return 'Connected';
            case 'connecting':
                return 'Connecting...';
            case 'disconnected':
                return 'Disconnected';
            case 'recording':
                return 'Recording';
            case 'calibrating':
                return 'Calibrating...';
            default:
                return 'Unknown';
        }
    };

    const getDotSize = () => {
        switch (size) {
            case 'sm':
                return 6;
            case 'lg':
                return 12;
            default:
                return 8;
        }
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

    const getFontSize = () => {
        switch (size) {
            case 'sm':
                return DesignSystem.Typography.sizes.xs;
            case 'lg':
                return DesignSystem.Typography.sizes.base;
            default:
                return DesignSystem.Typography.sizes.sm;
        }
    };

    if (variant === 'dot') {
        return (
            <View style={styles.dotContainer}>
                <View
                    style={[
                        styles.dot,
                        {
                            width: getDotSize(),
                            height: getDotSize(),
                            borderRadius: getDotSize() / 2,
                            backgroundColor: getStatusColor(),
                        },
                    ]}
                />
                {label && (
                    <Text style={[styles.dotLabel, { fontSize: getFontSize() }]}>
                        {getStatusText()}
                    </Text>
                )}
            </View>
        );
    }

    if (variant === 'pill') {
        return (
            <View style={[styles.pill, DesignSystem.ComponentStyles.statusPill]}>
                <View
                    style={[
                        styles.dot,
                        {
                            width: getDotSize(),
                            height: getDotSize(),
                            borderRadius: getDotSize() / 2,
                            backgroundColor: getStatusColor(),
                            marginRight: DesignSystem.Spacing.sm,
                        },
                    ]}
                />
                <Text style={[styles.pillText, { fontSize: getFontSize() }]}>
                    {getStatusText()}
                </Text>
            </View>
        );
    }

    if (variant === 'badge') {
        return (
            <View style={[styles.badge, { borderColor: getStatusColor() }]}>
                <Ionicons
                    name={getStatusIcon() as keyof typeof Ionicons.glyphMap}
                    size={getIconSize()}
                    color={getStatusColor()}
                    style={styles.badgeIcon}
                />
                <Text style={[styles.badgeText, { fontSize: getFontSize(), color: getStatusColor() }]}>
                    {getStatusText()}
                </Text>
            </View>
        );
    }

    return null;
}

const styles = StyleSheet.create({
    dotContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dot: {
        // Size set dynamically
    },
    dotLabel: {
        color: DesignSystem.Colors.foreground,
        marginLeft: DesignSystem.Spacing.sm,
    },
    pill: {
        // Styles from ComponentStyles.statusPill
    },
    pillText: {
        color: DesignSystem.Colors.foreground,
    },
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: DesignSystem.Spacing.md,
        paddingVertical: DesignSystem.Spacing.sm,
        borderRadius: DesignSystem.BorderRadius.md,
        borderWidth: 1,
        backgroundColor: 'transparent',
    },
    badgeIcon: {
        marginRight: DesignSystem.Spacing.sm,
    },
    badgeText: {
        fontWeight: DesignSystem.Typography.weights.medium,
    },
});

export default StatusIndicator;