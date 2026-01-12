import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Badge } from '../../types';
import { DesignSystem } from '../../constants/designSystem';

interface BadgeCardProps {
    badge: Badge;
    onPress?: () => void;
}

export function BadgeCard({ badge, onPress }: BadgeCardProps) {
    const isUnlocked = !!badge.unlockedAt;
    const Component = onPress ? TouchableOpacity : View;

    return (
        <Component
            style={[styles.container, !isUnlocked && styles.locked]}
            onPress={onPress}
            activeOpacity={onPress ? DesignSystem.Animations.activeOpacity : 1}
        >
            <View style={[styles.iconContainer, !isUnlocked && styles.lockedIcon]}>
                <Ionicons
                    name={badge.icon as keyof typeof Ionicons.glyphMap}
                    size={32}
                    color={isUnlocked ? DesignSystem.Colors.primary : DesignSystem.Colors.gray[500]}
                />
            </View>
            <Text style={[styles.name, !isUnlocked && styles.lockedText]}>
                {badge.name}
            </Text>
            <Text style={[styles.description, !isUnlocked && styles.lockedText]}>
                {badge.description}
            </Text>
            {badge.progress !== undefined && badge.maxProgress !== undefined && (
                <View style={styles.progressContainer}>
                    <View style={styles.progressBar}>
                        <View
                            style={[
                                styles.progressFill,
                                {
                                    width: `${(badge.progress / badge.maxProgress) * 100}%`,
                                    backgroundColor: isUnlocked ? DesignSystem.Colors.primary : DesignSystem.Colors.gray[500],
                                },
                            ]}
                        />
                    </View>
                    <Text style={styles.progressText}>
                        {badge.progress}/{badge.maxProgress}
                    </Text>
                </View>
            )}
            {isUnlocked && badge.unlockedAt && (
                <Text style={styles.unlockedDate}>
                    Unlocked {new Date(badge.unlockedAt).toLocaleDateString()}
                </Text>
            )}
        </Component>
    );
}

const styles = StyleSheet.create({
    container: {
        ...DesignSystem.ComponentStyles.card,
        alignItems: 'center',
        minHeight: 140,
    },
    locked: {
        opacity: DesignSystem.Animations.disabledOpacity,
    },
    iconContainer: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: DesignSystem.Colors.primary + '20',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: DesignSystem.Spacing.md,
    },
    lockedIcon: {
        backgroundColor: DesignSystem.Colors.gray[500] + '20',
    },
    name: {
        fontSize: DesignSystem.Typography.sizes.base,
        fontWeight: DesignSystem.Typography.weights.bold,
        color: DesignSystem.Colors.foreground,
        textAlign: 'center',
        marginBottom: DesignSystem.Spacing.xs,
    },
    description: {
        fontSize: DesignSystem.Typography.sizes.xs,
        color: DesignSystem.Colors.gray[400],
        textAlign: 'center',
        marginBottom: DesignSystem.Spacing.sm,
    },
    lockedText: {
        color: DesignSystem.Colors.gray[500],
    },
    progressContainer: {
        width: '100%',
        marginTop: DesignSystem.Spacing.sm,
    },
    progressBar: {
        height: 4,
        backgroundColor: DesignSystem.Colors.gray[700],
        borderRadius: DesignSystem.BorderRadius.sm,
        overflow: 'hidden',
        marginBottom: DesignSystem.Spacing.xs,
    },
    progressFill: {
        height: '100%',
        borderRadius: DesignSystem.BorderRadius.sm,
    },
    progressText: {
        fontSize: DesignSystem.Typography.sizes.xs,
        color: DesignSystem.Colors.gray[400],
        textAlign: 'center',
    },
    unlockedDate: {
        fontSize: DesignSystem.Typography.sizes.xs,
        color: DesignSystem.Colors.success,
        textAlign: 'center',
        marginTop: DesignSystem.Spacing.xs,
    },
});

export default BadgeCard;