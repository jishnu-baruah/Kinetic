import { View, Text, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { DesignSystem } from '../../constants/designSystem';
import Button from './Button';

interface ErrorStateProps {
    title?: string;
    message: string;
    actionLabel?: string;
    onAction?: () => void;
    icon?: keyof typeof Ionicons.glyphMap;
    fullScreen?: boolean;
}

export function ErrorState({
    title = 'Something went wrong',
    message,
    actionLabel,
    onAction,
    icon = 'alert-circle',
    fullScreen = false,
}: ErrorStateProps) {
    const containerStyle = fullScreen ? styles.fullScreenContainer : styles.container;

    return (
        <View style={containerStyle}>
            <View style={styles.iconContainer}>
                <Ionicons
                    name={icon}
                    size={48}
                    color={DesignSystem.Colors.destructive}
                />
            </View>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.message}>{message}</Text>
            {actionLabel && onAction && (
                <View style={styles.actionButton}>
                    <Button
                        title={actionLabel}
                        onPress={onAction}
                        variant="secondary"
                    />
                </View>
            )}
        </View>
    );
}

// Specialized error components
export function NetworkError({ onRetry }: { onRetry?: () => void }) {
    return (
        <ErrorState
            title="Connection Problem"
            message="Please check your internet connection and try again."
            actionLabel="Try Again"
            onAction={onRetry}
            icon="wifi"
        />
    );
}

export function DeviceError({ onReconnect }: { onReconnect?: () => void }) {
    return (
        <ErrorState
            title="Device Not Found"
            message="We couldn't find your ring sensor. Make sure it's turned on and nearby."
            actionLabel="Scan Again"
            onAction={onReconnect}
            icon="bluetooth"
        />
    );
}

export function GenericError({ message, onRetry }: { message?: string; onRetry?: () => void }) {
    return (
        <ErrorState
            title="Oops!"
            message={message || "Something unexpected happened. Please try again."}
            actionLabel="Try Again"
            onAction={onRetry}
            icon="alert-circle"
        />
    );
}

export function EmptyState({
    title,
    message,
    actionLabel,
    onAction,
    icon = 'document-outline',
}: {
    title: string;
    message: string;
    actionLabel?: string;
    onAction?: () => void;
    icon?: keyof typeof Ionicons.glyphMap;
}) {
    return (
        <View style={styles.container}>
            <View style={styles.iconContainer}>
                <Ionicons
                    name={icon}
                    size={48}
                    color={DesignSystem.Colors.gray[500]}
                />
            </View>
            <Text style={[styles.title, styles.emptyTitle]}>{title}</Text>
            <Text style={[styles.message, styles.emptyMessage]}>{message}</Text>
            {actionLabel && onAction && (
                <View style={styles.actionButton}>
                    <Button
                        title={actionLabel}
                        onPress={onAction}
                        variant="primary"
                    />
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: DesignSystem.Spacing.xl,
    },
    fullScreenContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: DesignSystem.Colors.background,
        padding: DesignSystem.Spacing.xl,
    },
    iconContainer: {
        marginBottom: DesignSystem.Spacing.lg,
    },
    title: {
        fontSize: DesignSystem.Typography.sizes.xl,
        fontWeight: DesignSystem.Typography.weights.bold,
        color: DesignSystem.Colors.foreground,
        textAlign: 'center',
        marginBottom: DesignSystem.Spacing.md,
    },
    message: {
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.gray[400],
        textAlign: 'center',
        lineHeight: DesignSystem.Typography.sizes.base * DesignSystem.Typography.lineHeights.relaxed,
        marginBottom: DesignSystem.Spacing.xl,
    },
    emptyTitle: {
        color: DesignSystem.Colors.gray[400],
    },
    emptyMessage: {
        color: DesignSystem.Colors.gray[500],
    },
    actionButton: {
        marginTop: DesignSystem.Spacing.base,
    },
});

export default ErrorState;