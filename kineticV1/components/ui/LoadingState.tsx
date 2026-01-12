import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { DesignSystem } from '../../constants/designSystem';

interface LoadingStateProps {
    message?: string;
    size?: 'small' | 'large';
    color?: string;
    fullScreen?: boolean;
}

export function LoadingState({
    message = 'Loading...',
    size = 'large',
    color = DesignSystem.Colors.primary,
    fullScreen = false,
}: LoadingStateProps) {
    const containerStyle = fullScreen ? styles.fullScreenContainer : styles.container;

    return (
        <View style={containerStyle}>
            <ActivityIndicator size={size} color={color} />
            {message && (
                <Text style={styles.message}>{message}</Text>
            )}
        </View>
    );
}

// Specialized loading components
export function FullScreenLoader({ message }: { message?: string }) {
    return (
        <LoadingState
            message={message}
            fullScreen={true}
        />
    );
}

export function InlineLoader({ message }: { message?: string }) {
    return (
        <LoadingState
            message={message}
            size="small"
            fullScreen={false}
        />
    );
}

export function CardLoader({ message }: { message?: string }) {
    return (
        <View style={[DesignSystem.ComponentStyles.card, styles.cardLoader]}>
            <LoadingState
                message={message}
                size="small"
                fullScreen={false}
            />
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
    },
    message: {
        marginTop: DesignSystem.Spacing.base,
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.gray[400],
        textAlign: 'center',
    },
    cardLoader: {
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 120,
    },
});

export default LoadingState;