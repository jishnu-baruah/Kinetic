import { Alert } from 'react-native';
import { Badge, Goal, MotionSession } from '../types';
import GamificationService from './GamificationService';

export interface RewardNotification {
    type: 'points' | 'badge' | 'goal' | 'streak';
    title: string;
    message: string;
    points?: number;
    badge?: Badge;
    goal?: Goal;
    streak?: number;
}

/**
 * Service for handling reward notifications and achievements
 */
export class RewardsService {
    private static instance: RewardsService;

    public static getInstance(): RewardsService {
        if (!RewardsService.instance) {
            RewardsService.instance = new RewardsService();
        }
        return RewardsService.instance;
    }

    /**
     * Process session completion and show appropriate rewards
     */
    public async processSessionRewards(session: MotionSession): Promise<void> {
        try {
            console.log('🎯 RewardsService: Processing session rewards for session:', session.id);

            const gamificationService = GamificationService.getInstance();
            const pointsAwarded = await gamificationService.awardPointsForSession(session);

            console.log('🎯 RewardsService: Points awarded:', pointsAwarded);

            // Get updated gamification data to check for new achievements
            const gamificationData = await gamificationService.getGamificationData();
            if (!gamificationData) {
                console.warn('🎯 RewardsService: No gamification data available');
                return;
            }

            console.log('🎯 RewardsService: Current gamification state:', {
                totalPoints: gamificationData.totalPoints,
                currentStreak: gamificationData.currentStreak,
                badgesUnlocked: gamificationData.badges.filter(b => b.unlockedAt).length
            });

            // Show points earned notification
            this.showPointsNotification(pointsAwarded, session);

            // Check for new badge unlocks
            const newBadges = gamificationData.badges.filter(badge =>
                badge.unlockedAt &&
                this.isRecentlyUnlocked(badge.unlockedAt)
            );

            console.log('🎯 RewardsService: New badges unlocked:', newBadges.length);
            for (const badge of newBadges) {
                this.showBadgeNotification(badge);
            }

            // Check for completed goals
            const completedGoals = gamificationData.goals.filter(goal =>
                goal.completedAt &&
                this.isRecentlyCompleted(goal.completedAt)
            );

            console.log('🎯 RewardsService: Goals completed:', completedGoals.length);
            for (const goal of completedGoals) {
                this.showGoalNotification(goal);
            }

            // Check for streak milestones
            this.checkStreakMilestones(gamificationData.currentStreak);

        } catch (error) {
            console.error('❌ RewardsService: Error processing session rewards:', error);
        }
    }

    /**
     * Show points earned notification
     */
    private showPointsNotification(points: number, session: MotionSession): void {
        const qualityText = ['Poor', 'Fair', 'Good', 'Great', 'Excellent'][session.quality - 1];
        const dataSourceText = session.dataSource === 'phone' ? ' (Phone IMU Bonus!)' : '';

        Alert.alert(
            `✨ +${points} Motion Points earned!`,
            `Quality: ${qualityText}${dataSourceText}\n\nKeep recording to unlock more rewards!`,
            [{ text: 'Awesome!', style: 'default' }]
        );
    }

    /**
     * Show badge unlock notification
     */
    private showBadgeNotification(badge: Badge): void {
        Alert.alert(
            '🏆 Badge Unlocked!',
            `${badge.name}\n\n${badge.description}`,
            [{ text: 'Amazing!', style: 'default' }]
        );
    }

    /**
     * Show goal completion notification
     */
    private showGoalNotification(goal: Goal): void {
        Alert.alert(
            '🎯 Goal Completed!',
            `${goal.description}\n\n+${goal.pointsReward} bonus points earned!`,
            [{ text: 'Great job!', style: 'default' }]
        );
    }

    /**
     * Check and notify about streak milestones
     */
    private checkStreakMilestones(currentStreak: number): void {
        const milestones = [3, 7, 14, 30, 50, 100];

        if (milestones.includes(currentStreak)) {
            const multiplier = this.getStreakMultiplier(currentStreak);
            Alert.alert(
                '🔥 Streak Milestone!',
                `${currentStreak} day streak achieved!\n\nYou now earn ${Math.round((multiplier - 1) * 100)}% bonus points!`,
                [{ text: 'Keep it up!', style: 'default' }]
            );
        }
    }

    /**
     * Get streak multiplier for display
     */
    private getStreakMultiplier(streak: number): number {
        if (streak >= 30) return 1.5;
        if (streak >= 7) return 1.2;
        if (streak >= 3) return 1.1;
        return 1.0;
    }

    /**
     * Check if badge was recently unlocked (within last 5 seconds)
     */
    private isRecentlyUnlocked(unlockedAt: Date): boolean {
        const now = new Date();
        const timeDiff = now.getTime() - unlockedAt.getTime();
        return timeDiff < 5000; // 5 seconds
    }

    /**
     * Check if goal was recently completed (within last 5 seconds)
     */
    private isRecentlyCompleted(completedAt: Date): boolean {
        const now = new Date();
        const timeDiff = now.getTime() - completedAt.getTime();
        return timeDiff < 5000; // 5 seconds
    }

    /**
     * Get user's current reward status summary
     */
    public async getRewardsSummary(): Promise<{
        totalPoints: number;
        currentStreak: number;
        unlockedBadges: number;
        completedGoals: number;
        nextMilestone: string;
    }> {
        try {
            const gamificationService = GamificationService.getInstance();
            const data = await gamificationService.getGamificationData();

            if (!data) {
                return {
                    totalPoints: 0,
                    currentStreak: 0,
                    unlockedBadges: 0,
                    completedGoals: 0,
                    nextMilestone: 'Complete your first session'
                };
            }

            const unlockedBadges = data.badges.filter(b => b.unlockedAt).length;
            const completedGoals = data.goals.filter(g => g.completedAt).length;
            const nextMilestone = this.getNextMilestone(data.totalPoints, data.currentStreak, unlockedBadges);

            return {
                totalPoints: data.totalPoints,
                currentStreak: data.currentStreak,
                unlockedBadges,
                completedGoals,
                nextMilestone
            };
        } catch (error) {
            console.error('Error getting rewards summary:', error);
            return {
                totalPoints: 0,
                currentStreak: 0,
                unlockedBadges: 0,
                completedGoals: 0,
                nextMilestone: 'Error loading rewards'
            };
        }
    }

    /**
     * Get next milestone for user motivation
     */
    private getNextMilestone(points: number, streak: number, badges: number): string {
        // Check point milestones
        if (points < 100) return `${100 - points} points to Century Club badge`;
        if (points < 500) return `${500 - points} points to High Achiever badge`;
        if (points < 1000) return `${1000 - points} points to Point Master badge`;

        // Check streak milestones
        if (streak < 3) return `${3 - streak} more days for streak bonus`;
        if (streak < 7) return `${7 - streak} more days for Week Warrior badge`;
        if (streak < 30) return `${30 - streak} more days for Consistency Champion badge`;

        // Check badge milestones
        if (badges < 5) return 'Unlock more badges by exploring different features';

        return 'You\'re doing amazing! Keep recording to earn more rewards';
    }

    /**
     * Show daily motivation message
     */
    public async showDailyMotivation(): Promise<void> {
        const summary = await this.getRewardsSummary();

        const messages = [
            `You have ${summary.totalPoints} points! Ready to earn more?`,
            `${summary.currentStreak} day streak going strong! 🔥`,
            `${summary.unlockedBadges} badges unlocked! What's next?`,
            `Next milestone: ${summary.nextMilestone}`,
        ];

        const randomMessage = messages[Math.floor(Math.random() * messages.length)];

        Alert.alert(
            '💪 Daily Motivation',
            randomMessage,
            [{ text: 'Let\'s go!', style: 'default' }]
        );
    }
}

export const rewardsService = RewardsService.getInstance();