import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Dimensions,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { GamificationData, Badge, Goal } from '../../types';
import StatusCard from '../ui/StatusCard';
import BadgeCard from '../ui/BadgeCard';
import ProgressRing from '../ui/ProgressRing';

const { width } = Dimensions.get('window');
const cardWidth = (width - 48) / 2;

interface RewardsDashboardProps {
    gamificationData: GamificationData;
    onRefresh: () => void;
    isRefreshing: boolean;
}

export default function RewardsDashboard({
    gamificationData,
    onRefresh,
    isRefreshing
}: RewardsDashboardProps) {

    const getDailyGoalProgress = (): { current: number; target: number; progress: number } => {
        const dailyGoal = gamificationData.goals.find(goal =>
            goal.type === 'daily' && !goal.completedAt
        );

        if (!dailyGoal) return { current: 0, target: 1, progress: 0 };

        return {
            current: dailyGoal.current,
            target: dailyGoal.target,
            progress: Math.min(dailyGoal.current / dailyGoal.target, 1),
        };
    };

    const getWeeklyGoalProgress = (): { current: number; target: number; progress: number } => {
        const weeklyGoal = gamificationData.goals.find(goal =>
            goal.type === 'weekly' && !goal.completedAt
        );

        if (!weeklyGoal) return { current: 0, target: 7, progress: 0 };

        return {
            current: weeklyGoal.current,
            target: weeklyGoal.target,
            progress: Math.min(weeklyGoal.current / weeklyGoal.target, 1),
        };
    };

    const getUnlockedBadges = (): Badge[] => {
        return gamificationData.badges.filter(badge => badge.unlockedAt);
    };

    const getLockedBadges = (): Badge[] => {
        return gamificationData.badges.filter(badge => !badge.unlockedAt);
    };

    const getStreakMultiplier = (): number => {
        const streak = gamificationData.currentStreak;
        if (streak >= 30) return 1.5;
        if (streak >= 7) return 1.2;
        if (streak >= 3) return 1.1;
        return 1.0;
    };

    const getNextStreakMilestone = (): { target: number; remaining: number } => {
        const streak = gamificationData.currentStreak;
        const milestones = [3, 7, 14, 30, 50, 100];

        for (const milestone of milestones) {
            if (streak < milestone) {
                return { target: milestone, remaining: milestone - streak };
            }
        }

        return { target: 100, remaining: 0 };
    };

    const dailyGoal = getDailyGoalProgress();
    const weeklyGoal = getWeeklyGoalProgress();
    const unlockedBadges = getUnlockedBadges();
    const lockedBadges = getLockedBadges();
    const streakMultiplier = getStreakMultiplier();
    const nextStreak = getNextStreakMilestone();

    return (
        <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
            {/* Header Section */}
            <View style={styles.header}>
                <Text style={styles.title}>Rewards & Progress</Text>
                <Text style={styles.subtitle}>
                    Track your progress and unlock achievements
                </Text>
            </View>

            {/* Points and Streak Overview */}
            <View style={styles.statsGrid}>
                <View style={styles.statWrapper}>
                    <StatusCard
                        title="Motion Points"
                        value={gamificationData.totalPoints.toLocaleString()}
                        subtitle="Earned through consistent contribution"
                        icon="star"
                        color="primary"
                    />
                </View>
                <View style={styles.statWrapper}>
                    <StatusCard
                        title="Current Streak"
                        value={`${gamificationData.currentStreak} days`}
                        subtitle={`Best: ${gamificationData.longestStreak} days`}
                        icon="flame"
                        color="accent"
                    />
                </View>
            </View>

            {/* Streak Bonus Info */}
            {streakMultiplier > 1.0 && (
                <View style={styles.bonusCard}>
                    <Ionicons name="flash" size={24} color="#f59e0b" />
                    <View style={styles.bonusText}>
                        <Text style={styles.bonusTitle}>
                            Streak Bonus Active!
                        </Text>
                        <Text style={styles.bonusDescription}>
                            You're earning {Math.round((streakMultiplier - 1) * 100)}% bonus points
                        </Text>
                    </View>
                </View>
            )}

            {/* Next Streak Milestone */}
            {nextStreak.remaining > 0 && (
                <View style={styles.milestoneCard}>
                    <Ionicons name="trophy" size={24} color="#06b6d4" />
                    <View style={styles.milestoneText}>
                        <Text style={styles.milestoneTitle}>
                            Next Milestone: {nextStreak.target} Days
                        </Text>
                        <Text style={styles.milestoneDescription}>
                            {nextStreak.remaining} more days to unlock higher bonus!
                        </Text>
                    </View>
                </View>
            )}

            {/* Daily Goal Progress */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Daily Goal</Text>
                <View style={styles.goalCard}>
                    <View style={styles.goalContent}>
                        <ProgressRing
                            progress={dailyGoal.progress}
                            size={80}
                            strokeWidth={8}
                            color="#9333ea"
                        >
                            <Text style={styles.goalProgress}>
                                {dailyGoal.current}/{dailyGoal.target}
                            </Text>
                        </ProgressRing>
                        <View style={styles.goalText}>
                            <Text style={styles.goalTitle}>
                                Record {dailyGoal.target} session{dailyGoal.target > 1 ? 's' : ''} today
                            </Text>
                            <Text style={styles.goalSubtitle}>
                                {dailyGoal.current >= dailyGoal.target
                                    ? '🎉 Goal completed!'
                                    : `${dailyGoal.target - dailyGoal.current} more to go`
                                }
                            </Text>
                        </View>
                    </View>
                </View>
            </View>

            {/* Weekly Goal Progress */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Weekly Goal</Text>
                <View style={styles.goalCard}>
                    <View style={styles.goalContent}>
                        <ProgressRing
                            progress={weeklyGoal.progress}
                            size={80}
                            strokeWidth={8}
                            color="#06b6d4"
                        >
                            <Text style={styles.goalProgress}>
                                {weeklyGoal.current}/{weeklyGoal.target}
                            </Text>
                        </ProgressRing>
                        <View style={styles.goalText}>
                            <Text style={styles.goalTitle}>
                                Record {weeklyGoal.target} sessions this week
                            </Text>
                            <Text style={styles.goalSubtitle}>
                                {weeklyGoal.current >= weeklyGoal.target
                                    ? '🎉 Goal completed!'
                                    : `${weeklyGoal.target - weeklyGoal.current} more to go`
                                }
                            </Text>
                        </View>
                    </View>
                </View>
            </View>

            {/* Unlocked Badges */}
            {unlockedBadges.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        Unlocked Badges ({unlockedBadges.length})
                    </Text>
                    <View style={styles.badgeGrid}>
                        {unlockedBadges.map((badge) => (
                            <View key={badge.id} style={styles.badgeWrapper}>
                                <BadgeCard badge={badge} />
                            </View>
                        ))}
                    </View>
                </View>
            )}

            {/* Available Badges */}
            {lockedBadges.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        Available Badges ({lockedBadges.length})
                    </Text>
                    <Text style={styles.sectionSubtitle}>
                        Keep recording to unlock these achievements
                    </Text>
                    <View style={styles.badgeGrid}>
                        {lockedBadges.map((badge) => (
                            <View key={badge.id} style={styles.badgeWrapper}>
                                <BadgeCard badge={badge} />
                            </View>
                        ))}
                    </View>
                </View>
            )}

            {/* Refresh Button */}
            <TouchableOpacity
                style={styles.refreshButton}
                onPress={onRefresh}
                disabled={isRefreshing}
            >
                <Ionicons
                    name="refresh"
                    size={20}
                    color="#9333ea"
                    style={isRefreshing ? styles.spinning : undefined}
                />
                <Text style={styles.refreshText}>
                    {isRefreshing ? 'Refreshing...' : 'Refresh Rewards'}
                </Text>
            </TouchableOpacity>

            {/* Future Earnings Message */}
            <View style={styles.futureEarningsCard}>
                <Ionicons name="information-circle" size={24} color="#06b6d4" />
                <View style={styles.futureEarningsText}>
                    <Text style={styles.futureEarningsTitle}>
                        Earnings Disclaimer
                    </Text>
                    <Text style={styles.futureEarningsDescription}>
                        If your data is used in AI training or licensing,
                        we'll notify you transparently.
                        {'\n\n'}
                        No hype. Just clarity.
                    </Text>
                </View>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0f0f14',
        padding: 16,
    },
    header: {
        marginBottom: 24,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#ffffff',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: '#9ca3af',
    },
    statsGrid: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 24,
    },
    statWrapper: {
        flex: 1,
    },
    bonusCard: {
        backgroundColor: '#1a1a1f',
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#f59e0b',
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    bonusText: {
        flex: 1,
        marginLeft: 12,
    },
    bonusTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#f59e0b',
        marginBottom: 4,
    },
    bonusDescription: {
        fontSize: 14,
        color: '#9ca3af',
    },
    milestoneCard: {
        backgroundColor: '#1a1a1f',
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#06b6d4',
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
    },
    milestoneText: {
        flex: 1,
        marginLeft: 12,
    },
    milestoneTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#06b6d4',
        marginBottom: 4,
    },
    milestoneDescription: {
        fontSize: 14,
        color: '#9ca3af',
    },
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#ffffff',
        marginBottom: 4,
    },
    sectionSubtitle: {
        fontSize: 14,
        color: '#9ca3af',
        marginBottom: 16,
    },
    goalCard: {
        backgroundColor: '#1a1a1f',
        borderRadius: 12,
        padding: 20,
        borderWidth: 1,
        borderColor: '#374151',
    },
    goalContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    goalProgress: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#ffffff',
        textAlign: 'center',
    },
    goalText: {
        flex: 1,
        marginLeft: 20,
    },
    goalTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#ffffff',
        marginBottom: 4,
    },
    goalSubtitle: {
        fontSize: 14,
        color: '#9ca3af',
    },
    badgeGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        justifyContent: 'space-between',
    },
    badgeWrapper: {
        width: cardWidth,
    },
    refreshButton: {
        backgroundColor: '#1a1a1f',
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#9333ea',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
    },
    refreshText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#9333ea',
        marginLeft: 8,
    },
    spinning: {
        // Add rotation animation if needed
    },
    futureEarningsCard: {
        backgroundColor: '#1a1a1f',
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#06b6d4',
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 32,
    },
    futureEarningsText: {
        flex: 1,
        marginLeft: 12,
    },
    futureEarningsTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#06b6d4',
        marginBottom: 8,
    },
    futureEarningsDescription: {
        fontSize: 14,
        color: '#9ca3af',
        lineHeight: 20,
    },
});