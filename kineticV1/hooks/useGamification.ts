import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GamificationData, Badge, Goal, MotionSession } from '../types';
import GamificationService from '../services/GamificationService';

interface UseGamificationReturn {
    gamificationData: GamificationData | null;
    isLoading: boolean;
    error: string | null;
    awardPointsForSession: (session: MotionSession) => Promise<number>;
    refreshData: () => Promise<void>;
    resetDailyGoals: () => Promise<void>;
    fixExistingGoals: () => Promise<void>;
}

export function useGamification(): UseGamificationReturn {
    const [gamificationData, setGamificationData] = useState<GamificationData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const gamificationService = GamificationService.getInstance();

    /**
     * Load gamification data
     */
    const loadData = useCallback(async () => {
        try {
            setIsLoading(true);
            setError(null);
            const data = await gamificationService.initialize();
            setGamificationData(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load gamification data');
            console.error('Error loading gamification data:', err);
        } finally {
            setIsLoading(false);
        }
    }, [gamificationService]);

    /**
     * Refresh gamification data
     */
    const refreshData = useCallback(async () => {
        try {
            console.log('🎯 useGamification: Refreshing data...');
            setError(null);
            const data = await gamificationService.getGamificationData();
            console.log('🎯 useGamification: Fresh data loaded:', {
                totalPoints: data?.totalPoints,
                currentStreak: data?.currentStreak,
                badgesCount: data?.badges?.length
            });
            setGamificationData(data);
        } catch (err) {
            console.error('❌ useGamification: Error refreshing gamification data:', err);
            setError(err instanceof Error ? err.message : 'Failed to refresh gamification data');
        }
    }, [gamificationService]);

    /**
     * Award points for a completed session
     */
    const awardPointsForSession = useCallback(async (session: MotionSession): Promise<number> => {
        try {
            setError(null);
            const pointsAwarded = await gamificationService.awardPointsForSession(session);

            // Refresh data to get updated state
            await refreshData();

            return pointsAwarded;
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to award points');
            console.error('Error awarding points:', err);
            throw err;
        }
    }, [gamificationService, refreshData]);

    /**
     * Fix existing goals based on recorded sessions
     */
    const fixExistingGoals = useCallback(async () => {
        try {
            setError(null);
            console.log('🔧 useGamification: Fixing existing goals...');
            await gamificationService.fixExistingGoals();
            await refreshData();
            console.log('🔧 useGamification: Goals fixed successfully');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to fix goals');
            console.error('❌ useGamification: Error fixing goals:', err);
        }
    }, [gamificationService, refreshData]);
    const resetDailyGoals = useCallback(async () => {
        try {
            setError(null);
            await gamificationService.resetDailyGoals();
            await refreshData();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to reset daily goals');
            console.error('Error resetting daily goals:', err);
        }
    }, [gamificationService, refreshData]);

    // Load data on mount
    useEffect(() => {
        loadData();
    }, [loadData]);

    // Auto-reset daily goals at midnight
    useEffect(() => {
        const checkAndResetDailyGoals = async () => {
            const now = new Date();
            const lastReset = await AsyncStorage.getItem('lastDailyGoalReset');
            const today = now.toDateString();

            if (lastReset !== today) {
                await resetDailyGoals();
                await AsyncStorage.setItem('lastDailyGoalReset', today);
            }
        };

        // Check on mount
        checkAndResetDailyGoals();

        // Set up interval to check every hour
        const interval = setInterval(checkAndResetDailyGoals, 60 * 60 * 1000);

        return () => clearInterval(interval);
    }, [resetDailyGoals]);

    return {
        gamificationData,
        isLoading,
        error,
        awardPointsForSession,
        refreshData,
        resetDailyGoals,
        fixExistingGoals,
    };
}

export default useGamification;