import { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, ViewStyle } from 'react-native';
import { DesignSystem } from '../../constants/designSystem';

interface SkeletonProps {
    width?: number | string;
    height?: number;
    borderRadius?: number;
    style?: ViewStyle;
}

export function Skeleton({
    width = '100%',
    height = 20,
    borderRadius = DesignSystem.BorderRadius.base,
    style,
}: SkeletonProps) {
    const animatedValue = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const animation = Animated.loop(
            Animated.sequence([
                Animated.timing(animatedValue, {
                    toValue: 1,
                    duration: 1000,
                    useNativeDriver: false,
                }),
                Animated.timing(animatedValue, {
                    toValue: 0,
                    duration: 1000,
                    useNativeDriver: false,
                }),
            ])
        );

        animation.start();

        return () => animation.stop();
    }, [animatedValue]);

    const backgroundColor = animatedValue.interpolate({
        inputRange: [0, 1],
        outputRange: [DesignSystem.Colors.gray[800], DesignSystem.Colors.gray[700]],
    });

    return (
        <Animated.View
            style={[
                styles.skeleton,
                {
                    width: width as any,
                    height,
                    borderRadius,
                    backgroundColor,
                },
                style,
            ]}
        />
    );
}

// Specialized skeleton components
export function SkeletonCard() {
    return (
        <View style={[DesignSystem.ComponentStyles.card, styles.skeletonCard]}>
            <View style={styles.skeletonCardHeader}>
                <Skeleton width={40} height={40} borderRadius={20} />
                <View style={styles.skeletonCardText}>
                    <Skeleton width="60%" height={16} />
                    <Skeleton width="40%" height={12} style={{ marginTop: 8 }} />
                </View>
            </View>
            <Skeleton width="100%" height={12} style={{ marginTop: 16 }} />
            <Skeleton width="80%" height={12} style={{ marginTop: 8 }} />
        </View>
    );
}

export function SkeletonList({ count = 3 }: { count?: number }) {
    return (
        <View>
            {Array.from({ length: count }).map((_, index) => (
                <View key={`skeleton-item-${index}`} style={styles.skeletonListItem}>
                    <Skeleton width={48} height={48} borderRadius={24} />
                    <View style={styles.skeletonListText}>
                        <Skeleton width="70%" height={16} />
                        <Skeleton width="50%" height={12} style={{ marginTop: 8 }} />
                    </View>
                </View>
            ))}
        </View>
    );
}

export function SkeletonText({ lines = 3 }: { lines?: number }) {
    return (
        <View>
            {Array.from({ length: lines }).map((_, index) => (
                <Skeleton
                    key={`skeleton-text-${index}`}
                    width={index === lines - 1 ? '60%' : '100%'}
                    height={16}
                    style={{ marginBottom: 8 }}
                />
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    skeleton: {
        // Base skeleton styles
    },
    skeletonCard: {
        // Card skeleton container
    },
    skeletonCardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    skeletonCardText: {
        flex: 1,
        marginLeft: DesignSystem.Spacing.md,
    },
    skeletonListItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: DesignSystem.Spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: DesignSystem.Colors.border,
    },
    skeletonListText: {
        flex: 1,
        marginLeft: DesignSystem.Spacing.md,
    },
});

export default Skeleton;