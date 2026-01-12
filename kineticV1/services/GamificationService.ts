import { GamificationData, Badge, Goal, MotionSession } from '../types';
import { GamificationStorage, SessionStorage } from '../utils/storage';

export class GamificationService {
    private static instance: GamificationService;
    private gamificationData: GamificationData | null = null;

    private constructor() { }

    public static getInstance(): GamificationService {
        if (!GamificationService.instance) {
            GamificationService.instance = new GamificationService();
        }
        return GamificationService.instance;
    }

    /**
     * Initialize gamification data for a new user or load existing data
     */
    public async initialize(): Promise<GamificationData> {
        try {
            this.gamificationData = await GamificationStorage.getGamificationData();

            if (!this.gamificationData) {
                // Create initial gamification data for new user
                this.gamificationData = this.createInitialGamificationData();
                await GamificationStorage.saveGamificationData(this.gamificationData);
            }

            return this.gamificationData;
        } catch (error) {
            console.error('Error initializing gamification service:', error);
            throw error;
        }
    }

    /**
     * Calculate and award points for a completed session
     * Base points: 10 per session
     * Quality bonus: 0-5 additional points based on session quality (1-5 stars)
     * Duration bonus: 1 point per 30 seconds of recording
     * Data source bonus: 5 extra points for phone IMU data (more effort)
     * Streak multiplier: 1.1x for 3+ days, 1.2x for 7+ days, 1.5x for 30+ days
     */
    public async awardPointsForSession(session: MotionSession): Promise<number> {
        try {
            if (!this.gamificationData) {
                await this.initialize();
            }

            // Base points calculation
            const basePoints = 10;
            const qualityBonus = Math.max(0, session.quality - 1); // 0-4 bonus points
            const durationBonus = Math.floor(session.duration / 30); // 1 point per 30 seconds
            const dataSourceBonus = session.dataSource === 'phone' ? 5 : 0; // Bonus for phone IMU

            let totalPoints = basePoints + qualityBonus + durationBonus + dataSourceBonus;

            // Apply streak multiplier before updating streak
            const streakMultiplier = this.getStreakMultiplier();
            totalPoints = Math.floor(totalPoints * streakMultiplier);

            // Update session with actual points earned
            session.pointsEarned = totalPoints;

            // Update total points
            this.gamificationData!.totalPoints += totalPoints;

            // Update last activity date
            this.gamificationData!.lastActivityDate = new Date();

            // Update streak
            await this.updateStreak();

            // Check for badge unlocks
            const unlockedBadges = await this.checkBadgeUnlocks();

            // Update goals progress
            await this.updateGoalsProgress(session);

            // Save updated data
            await GamificationStorage.saveGamificationData(this.gamificationData!);

            // Log achievement details
            console.log('🎯 Points awarded:', {
                basePoints,
                qualityBonus,
                durationBonus,
                dataSourceBonus,
                streakMultiplier,
                totalPoints,
                unlockedBadges: unlockedBadges.length
            });

            return totalPoints;
        } catch (error) {
            console.error('Error awarding points for session:', error);
            throw error;
        }
    }

    /**
     * Get streak multiplier based on current streak
     */
    private getStreakMultiplier(): number {
        if (!this.gamificationData) return 1.0;

        const streak = this.gamificationData.currentStreak;
        if (streak >= 30) return 1.5;
        if (streak >= 7) return 1.2;
        if (streak >= 3) return 1.1;
        return 1.0;
    }

    /**
     * Update daily streak based on activity
     */
    private async updateStreak(): Promise<void> {
        if (!this.gamificationData) return;

        const today = new Date();
        const lastActivity = this.gamificationData.lastActivityDate;

        // Reset time to start of day for comparison
        const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const lastActivityStart = new Date(lastActivity.getFullYear(), lastActivity.getMonth(), lastActivity.getDate());

        const daysDifference = Math.floor((todayStart.getTime() - lastActivityStart.getTime()) / (1000 * 60 * 60 * 24));

        if (daysDifference === 0) {
            // Same day - streak continues (no change needed)
            return;
        } else if (daysDifference === 1) {
            // Next day - increment streak
            this.gamificationData.currentStreak += 1;

            // Update longest streak if current exceeds it
            if (this.gamificationData.currentStreak > this.gamificationData.longestStreak) {
                this.gamificationData.longestStreak = this.gamificationData.currentStreak;
            }
        } else {
            // Gap in activity - reset streak to 1 (today's activity)
            this.gamificationData.currentStreak = 1;
        }
    }

    /**
     * Check and unlock badges based on current progress
     */
    private async checkBadgeUnlocks(): Promise<Badge[]> {
        if (!this.gamificationData) return [];

        const unlockedBadges: Badge[] = [];

        for (const badge of this.gamificationData.badges) {
            if (!badge.unlockedAt && await this.isBadgeUnlockConditionMet(badge)) {
                badge.unlockedAt = new Date();
                unlockedBadges.push(badge);
                console.log('🏆 Badge unlocked:', badge.name);
            }
        }

        return unlockedBadges;
    }

    /**
     * Check if badge unlock condition is met
     */
    private async isBadgeUnlockConditionMet(badge: Badge): Promise<boolean> {
        if (!this.gamificationData) return false;

        switch (badge.id) {
            case 'first-session':
                return this.gamificationData.totalPoints >= 10;

            case 'streak-3':
                return this.gamificationData.currentStreak >= 3;

            case 'streak-7':
                return this.gamificationData.currentStreak >= 7;

            case 'streak-30':
                return this.gamificationData.currentStreak >= 30;

            case 'points-100':
                return this.gamificationData.totalPoints >= 100;

            case 'points-500':
                return this.gamificationData.totalPoints >= 500;

            case 'points-1000':
                return this.gamificationData.totalPoints >= 1000;

            case 'phone-pioneer':
                // Check if user has used phone IMU data source
                return await this.hasUsedPhoneIMU();

            case 'quality-master':
                // Check if user has 10 sessions with 5-star quality
                return await this.getHighQualitySessionCount() >= 10;

            case 'data-contributor':
                // Check if user has 25 total sessions
                return await this.getTotalSessionCount() >= 25;

            case 'consistency-king':
                // Check if user has 100 total sessions
                return await this.getTotalSessionCount() >= 100;

            default:
                return false;
        }
    }

    /**
     * Check if user has used phone IMU data source
     */
    private async hasUsedPhoneIMU(): Promise<boolean> {
        try {
            const sessions = await SessionStorage.getSessions();
            return sessions.some(session => session.dataSource === 'phone');
        } catch (error) {
            console.error('Error checking phone IMU usage:', error);
            return false;
        }
    }

    /**
     * Get count of high quality sessions (5 stars)
     */
    private async getHighQualitySessionCount(): Promise<number> {
        try {
            const sessions = await SessionStorage.getSessions();
            return sessions.filter(session => session.quality === 5).length;
        } catch (error) {
            console.error('Error getting high quality session count:', error);
            return 0;
        }
    }

    /**
     * Get total session count
     */
    private async getTotalSessionCount(): Promise<number> {
        try {
            const sessions = await SessionStorage.getSessions();
            return sessions.length;
        } catch (error) {
            console.error('Error getting total session count:', error);
            return 0;
        }
    }

    /**
     * Update progress on daily and weekly goals
     */
    private async updateGoalsProgress(session: MotionSession): Promise<void> {
        if (!this.gamificationData) return;

        const today = new Date();
        console.log('🎯 Updating goals progress for session on:', today.toDateString());

        for (const goal of this.gamificationData.goals) {
            if (goal.completedAt) {
                console.log('🎯 Skipping completed goal:', goal.description);
                continue; // Skip completed goals
            }

            switch (goal.type) {
                case 'daily':
                    // Always increment daily goals (they reset daily)
                    goal.current += 1;
                    console.log('🎯 Daily goal progress:', goal.description, `${goal.current}/${goal.target}`);

                    if (goal.current >= goal.target && !goal.completedAt) {
                        goal.completedAt = new Date();
                        this.gamificationData.totalPoints += goal.pointsReward;
                        console.log('🎯 Daily goal completed:', goal.description, '+' + goal.pointsReward + ' points');
                    }
                    break;

                case 'weekly':
                    // Always increment weekly goals (they reset weekly)
                    goal.current += 1;
                    console.log('🎯 Weekly goal progress:', goal.description, `${goal.current}/${goal.target}`);

                    if (goal.current >= goal.target && !goal.completedAt) {
                        goal.completedAt = new Date();
                        this.gamificationData.totalPoints += goal.pointsReward;
                        console.log('🎯 Weekly goal completed:', goal.description, '+' + goal.pointsReward + ' points');
                    }
                    break;

                case 'milestone':
                    // Milestone goals are checked in badge unlock logic
                    break;
            }
        }

        // Reset goals if needed
        await this.resetExpiredGoals();
    }

    /**
     * Reset expired daily and weekly goals
     */
    private async resetExpiredGoals(): Promise<void> {
        if (!this.gamificationData) return;

        const today = new Date();
        let goalsReset = false;

        for (const goal of this.gamificationData.goals) {
            if (goal.type === 'daily') {
                // Reset daily goals if it's a new day
                const lastActivityDate = this.gamificationData.lastActivityDate;
                if (!this.isSameDay(today, lastActivityDate)) {
                    if (goal.current > 0 || goal.completedAt) {
                        console.log('🔄 Resetting daily goal for new day:', goal.description, `was ${goal.current}/${goal.target}`);
                        goal.current = 0;
                        goal.completedAt = undefined;
                        goalsReset = true;
                    }
                }
            } else if (goal.type === 'weekly') {
                // Reset weekly goals if it's a new week
                const lastActivityDate = this.gamificationData.lastActivityDate;
                if (!this.isSameWeek(today, lastActivityDate)) {
                    if (goal.current > 0 || goal.completedAt) {
                        console.log('🔄 Resetting weekly goal for new week:', goal.description, `was ${goal.current}/${goal.target}`);
                        goal.current = 0;
                        goal.completedAt = undefined;
                        goalsReset = true;
                    }
                }
            }
        }

        if (goalsReset) {
            await GamificationStorage.saveGamificationData(this.gamificationData);
        }
    }

    /**
     * Fix existing gamification data by recalculating goals based on today's sessions
     */
    public async fixExistingGoals(): Promise<void> {
        try {
            console.log('🔧 Fixing existing goals based on today\'s sessions...');

            if (!this.gamificationData) {
                await this.initialize();
            }

            console.log('🔧 Current gamification data:', {
                totalPoints: this.gamificationData?.totalPoints,
                goalsCount: this.gamificationData?.goals?.length,
                goals: this.gamificationData?.goals?.map(g => ({ id: g.id, type: g.type, current: g.current, target: g.target }))
            });

            // If no goals exist, create them first
            if (!this.gamificationData!.goals || this.gamificationData!.goals.length === 0) {
                console.log('🔧 No goals found! Creating default goals...');
                this.gamificationData!.goals = this.createInitialGoals();
                console.log('🔧 Created', this.gamificationData!.goals.length, 'default goals');
            }

            // Get today's sessions
            const sessions = await SessionStorage.getSessions();
            const today = new Date();
            const todaySessions = sessions.filter(session =>
                this.isSameDay(session.recordedAt, today)
            );

            console.log('🔧 Found', todaySessions.length, 'sessions recorded today');

            // Reset and recalculate daily goals
            let dailyGoalsUpdated = 0;
            for (const goal of this.gamificationData!.goals) {
                if (goal.type === 'daily') {
                    const oldCurrent = goal.current;
                    goal.current = todaySessions.length;
                    goal.completedAt = goal.current >= goal.target ? new Date() : undefined;
                    console.log('🔧 Fixed daily goal:', goal.description, `${oldCurrent} -> ${goal.current}/${goal.target}`, goal.completedAt ? '(completed)' : '');
                    dailyGoalsUpdated++;
                }
            }
            console.log('🔧 Updated', dailyGoalsUpdated, 'daily goals');

            // Get this week's sessions for weekly goals
            const thisWeekSessions = sessions.filter(session =>
                this.isSameWeek(session.recordedAt, today)
            );

            console.log('🔧 Found', thisWeekSessions.length, 'sessions recorded this week');

            // Reset and recalculate weekly goals
            let weeklyGoalsUpdated = 0;
            for (const goal of this.gamificationData!.goals) {
                if (goal.type === 'weekly') {
                    const oldCurrent = goal.current;
                    goal.current = thisWeekSessions.length;
                    goal.completedAt = goal.current >= goal.target ? new Date() : undefined;
                    console.log('🔧 Fixed weekly goal:', goal.description, `${oldCurrent} -> ${goal.current}/${goal.target}`, goal.completedAt ? '(completed)' : '');
                    weeklyGoalsUpdated++;
                }
            }
            console.log('🔧 Updated', weeklyGoalsUpdated, 'weekly goals');

            // Save the fixed data
            await GamificationStorage.saveGamificationData(this.gamificationData!);
            console.log('🔧 Goals fixed and saved successfully');

        } catch (error) {
            console.error('❌ Error fixing existing goals:', error);
        }
    }
    public async getGamificationData(): Promise<GamificationData | null> {
        try {
            // Always read fresh data from storage instead of using cached data
            this.gamificationData = await GamificationStorage.getGamificationData();
            return this.gamificationData;
        } catch (error) {
            console.error('Error getting fresh gamification data:', error);
            // Fallback to cached data if storage read fails
            if (!this.gamificationData) {
                await this.initialize();
            }
            return this.gamificationData;
        }
    }

    /**
     * Reset daily goals at the start of a new day
     */
    public async resetDailyGoals(): Promise<void> {
        if (!this.gamificationData) return;

        const today = new Date();

        for (const goal of this.gamificationData.goals) {
            if (goal.type === 'daily' && goal.completedAt) {
                const completedDate = new Date(goal.completedAt);
                if (!this.isSameDay(today, completedDate)) {
                    goal.current = 0;
                    goal.completedAt = undefined;
                }
            }
        }

        await GamificationStorage.saveGamificationData(this.gamificationData);
    }

    /**
     * Create initial gamification data for new users
     */
    private createInitialGamificationData(): GamificationData {
        return {
            totalPoints: 0,
            currentStreak: 0,
            longestStreak: 0,
            lastActivityDate: new Date(),
            badges: this.createInitialBadges(),
            goals: this.createInitialGoals(),
        };
    }

    /**
     * Create initial badge set
     */
    private createInitialBadges(): Badge[] {
        return [
            {
                id: 'first-session',
                name: 'First Steps',
                description: 'Complete your first motion recording session',
                icon: 'star',
            },
            {
                id: 'streak-3',
                name: 'Getting Started',
                description: 'Record motion data for 3 consecutive days',
                icon: 'flame',
            },
            {
                id: 'streak-7',
                name: 'Week Warrior',
                description: 'Maintain a 7-day recording streak',
                icon: 'trophy',
            },
            {
                id: 'streak-30',
                name: 'Consistency Champion',
                description: 'Achieve a 30-day recording streak',
                icon: 'medal',
            },
            {
                id: 'points-100',
                name: 'Century Club',
                description: 'Earn your first 100 points',
                icon: 'ribbon',
            },
            {
                id: 'points-500',
                name: 'High Achiever',
                description: 'Accumulate 500 total points',
                icon: 'diamond',
            },
            {
                id: 'points-1000',
                name: 'Point Master',
                description: 'Reach the 1000 point milestone',
                icon: 'crown',
            },
            {
                id: 'phone-pioneer',
                name: 'Phone Pioneer',
                description: 'Use phone IMU sensors for motion recording',
                icon: 'phone-portrait',
            },
            {
                id: 'quality-master',
                name: 'Quality Master',
                description: 'Record 10 sessions with perfect 5-star quality',
                icon: 'star-outline',
            },
            {
                id: 'data-contributor',
                name: 'Data Contributor',
                description: 'Complete 25 recording sessions',
                icon: 'analytics',
            },
            {
                id: 'consistency-king',
                name: 'Consistency King',
                description: 'Complete 100 recording sessions',
                icon: 'infinite',
            },
        ];
    }

    /**
     * Create initial goals set
     */
    private createInitialGoals(): Goal[] {
        return [
            {
                id: 'daily-1',
                type: 'daily',
                target: 1,
                current: 0,
                description: 'Record 1 session today',
                pointsReward: 5,
            },
            {
                id: 'daily-3',
                type: 'daily',
                target: 3,
                current: 0,
                description: 'Record 3 sessions today',
                pointsReward: 15,
            },
            {
                id: 'daily-5',
                type: 'daily',
                target: 5,
                current: 0,
                description: 'Record 5 sessions today',
                pointsReward: 30,
            },
            {
                id: 'weekly-7',
                type: 'weekly',
                target: 7,
                current: 0,
                description: 'Record 7 sessions this week',
                pointsReward: 25,
            },
            {
                id: 'weekly-15',
                type: 'weekly',
                target: 15,
                current: 0,
                description: 'Record 15 sessions this week',
                pointsReward: 50,
            },
            {
                id: 'weekly-25',
                type: 'weekly',
                target: 25,
                current: 0,
                description: 'Record 25 sessions this week',
                pointsReward: 100,
            },
        ];
    }

    /**
     * Utility function to check if two dates are on the same day
     */
    private isSameDay(date1: Date, date2: Date): boolean {
        return date1.getFullYear() === date2.getFullYear() &&
            date1.getMonth() === date2.getMonth() &&
            date1.getDate() === date2.getDate();
    }

    /**
     * Utility function to check if two dates are in the same week
     */
    private isSameWeek(date1: Date, date2: Date): boolean {
        const startOfWeek1 = new Date(date1);
        startOfWeek1.setDate(date1.getDate() - date1.getDay());
        startOfWeek1.setHours(0, 0, 0, 0);

        const startOfWeek2 = new Date(date2);
        startOfWeek2.setDate(date2.getDate() - date2.getDay());
        startOfWeek2.setHours(0, 0, 0, 0);

        return startOfWeek1.getTime() === startOfWeek2.getTime();
    }
}

export default GamificationService;