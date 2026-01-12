import AsyncStorage from '@react-native-async-storage/async-storage';
import { MotionSession, GamificationData, UserPreferences, User, Badge, Goal } from '../types';

// Storage keys
const STORAGE_KEYS = {
    SESSIONS: '@kinetic/sessions',
    GAMIFICATION: '@kinetic/gamification',
    USER_PREFERENCES: '@kinetic/user_preferences',
    USER_DATA: '@kinetic/user_data',
    LAST_SYNC: '@kinetic/last_sync',
    APP_STATE: '@kinetic/app_state',
    OFFLINE_QUEUE: '@kinetic/offline_queue',
} as const;

// Storage version for migration handling
const STORAGE_VERSION = '1.0.0';
const VERSION_KEY = '@kinetic/storage_version';

// Data validation functions
const validateSession = (session: any): session is MotionSession => {
    return (
        session &&
        typeof session.id === 'string' &&
        typeof session.userId === 'string' &&
        ['left', 'right'].includes(session.hand) &&
        ['thumb', 'index', 'middle', 'ring', 'pinky'].includes(session.finger) &&
        typeof session.duration === 'number' &&
        typeof session.quality === 'number' &&
        typeof session.pointsEarned === 'number' &&
        Array.isArray(session.data)
    );
};

const validateGamificationData = (data: any): data is GamificationData => {
    return (
        data &&
        typeof data.totalPoints === 'number' &&
        typeof data.currentStreak === 'number' &&
        typeof data.longestStreak === 'number' &&
        Array.isArray(data.badges) &&
        Array.isArray(data.goals)
    );
};

const validateUserPreferences = (prefs: any): prefs is UserPreferences => {
    return (
        prefs &&
        typeof prefs.dailyGoalTarget === 'number' &&
        prefs.notifications &&
        typeof prefs.notifications === 'object' &&
        prefs.dataSharing &&
        typeof prefs.dataSharing === 'object'
    );
};

// Enhanced error handling
class StorageError extends Error {
    constructor(message: string, public operation: string, public key?: string) {
        super(message);
        this.name = 'StorageError';
    }
}

// Storage migration utilities
const StorageMigration = {
    async checkAndMigrate(): Promise<void> {
        try {
            const currentVersion = await AsyncStorage.getItem(VERSION_KEY);
            if (currentVersion !== STORAGE_VERSION) {
                console.log(`Migrating storage from ${currentVersion || 'unknown'} to ${STORAGE_VERSION}`);
                await this.performMigration(currentVersion);
                await AsyncStorage.setItem(VERSION_KEY, STORAGE_VERSION);
            }
        } catch (error) {
            console.error('Storage migration failed:', error);
            throw new StorageError('Migration failed', 'migrate');
        }
    },

    async performMigration(fromVersion: string | null): Promise<void> {
        // Handle migration logic here if needed in the future
        // For now, just ensure all required keys exist
        const requiredKeys = Object.values(STORAGE_KEYS);
        for (const key of requiredKeys) {
            const exists = await AsyncStorage.getItem(key);
            if (!exists && key !== STORAGE_KEYS.LAST_SYNC && key !== STORAGE_KEYS.OFFLINE_QUEUE) {
                // Initialize with empty data structure
                switch (key) {
                    case STORAGE_KEYS.SESSIONS:
                        await AsyncStorage.setItem(key, JSON.stringify([]));
                        break;
                    case STORAGE_KEYS.GAMIFICATION:
                        const defaultGamification: GamificationData = {
                            totalPoints: 0,
                            currentStreak: 0,
                            longestStreak: 0,
                            lastActivityDate: new Date(),
                            badges: [],
                            goals: []
                        };
                        await AsyncStorage.setItem(key, JSON.stringify(defaultGamification));
                        break;
                    case STORAGE_KEYS.USER_PREFERENCES:
                        const defaultPrefs: UserPreferences = {
                            dailyGoalTarget: 3,
                            notifications: {
                                dailyReminders: true,
                                streakReminders: true,
                                goalAchievements: true,
                                newFeatures: false
                            },
                            theme: 'system',
                            dataSharing: {
                                allowAnonymousSharing: true,
                                allowResearchUse: true,
                                allowCommercialUse: false
                            }
                        };
                        await AsyncStorage.setItem(key, JSON.stringify(defaultPrefs));
                        break;
                }
            }
        }
    }
};

// Enhanced Session storage functions
export const SessionStorage = {
    async getSessions(): Promise<MotionSession[]> {
        try {
            const sessionsJson = await AsyncStorage.getItem(STORAGE_KEYS.SESSIONS);
            if (!sessionsJson) return [];

            const sessions = JSON.parse(sessionsJson);

            // Validate and convert date strings back to Date objects
            const validSessions = sessions
                .filter(validateSession)
                .map((session: any) => ({
                    ...session,
                    recordedAt: new Date(session.recordedAt),
                }));

            // If validation filtered out sessions, save the cleaned data
            if (validSessions.length !== sessions.length) {
                await this.saveSessions(validSessions);
            }

            return validSessions;
        } catch (error) {
            console.error('Error loading sessions:', error);
            throw new StorageError('Failed to load sessions', 'getSessions', STORAGE_KEYS.SESSIONS);
        }
    },

    async saveSessions(sessions: MotionSession[]): Promise<void> {
        try {
            // Validate all sessions before saving
            const validSessions = sessions.filter(validateSession);
            if (validSessions.length !== sessions.length) {
                console.warn(`Filtered out ${sessions.length - validSessions.length} invalid sessions`);
            }

            const sessionsJson = JSON.stringify(validSessions);
            await AsyncStorage.setItem(STORAGE_KEYS.SESSIONS, sessionsJson);
        } catch (error) {
            console.error('Error saving sessions:', error);
            throw new StorageError('Failed to save sessions', 'saveSessions', STORAGE_KEYS.SESSIONS);
        }
    },

    async addSession(session: MotionSession): Promise<void> {
        try {
            if (!validateSession(session)) {
                throw new StorageError('Invalid session data', 'addSession');
            }

            const existingSessions = await this.getSessions();
            const updatedSessions = [...existingSessions, session];
            await this.saveSessions(updatedSessions);
        } catch (error) {
            if (error instanceof StorageError) throw error;
            console.error('Error adding session:', error);
            throw new StorageError('Failed to add session', 'addSession');
        }
    },

    async updateSession(sessionId: string, updates: Partial<MotionSession>): Promise<void> {
        try {
            const sessions = await this.getSessions();
            const sessionIndex = sessions.findIndex(s => s.id === sessionId);

            if (sessionIndex === -1) {
                throw new StorageError('Session not found', 'updateSession', sessionId);
            }

            const updatedSession = { ...sessions[sessionIndex], ...updates };

            if (!validateSession(updatedSession)) {
                throw new StorageError('Invalid session update data', 'updateSession', sessionId);
            }

            sessions[sessionIndex] = updatedSession;
            await this.saveSessions(sessions);
        } catch (error) {
            if (error instanceof StorageError) throw error;
            console.error('Error updating session:', error);
            throw new StorageError('Failed to update session', 'updateSession', sessionId);
        }
    },

    async deleteSession(sessionId: string): Promise<void> {
        try {
            const sessions = await this.getSessions();
            const filteredSessions = sessions.filter(session => session.id !== sessionId);

            if (filteredSessions.length === sessions.length) {
                throw new StorageError('Session not found', 'deleteSession', sessionId);
            }

            await this.saveSessions(filteredSessions);
        } catch (error) {
            if (error instanceof StorageError) throw error;
            console.error('Error deleting session:', error);
            throw new StorageError('Failed to delete session', 'deleteSession', sessionId);
        }
    },

    async getSessionsByDateRange(startDate: Date, endDate: Date): Promise<MotionSession[]> {
        try {
            const sessions = await this.getSessions();
            return sessions.filter(session =>
                session.recordedAt >= startDate && session.recordedAt <= endDate
            );
        } catch (error) {
            console.error('Error getting sessions by date range:', error);
            throw new StorageError('Failed to get sessions by date range', 'getSessionsByDateRange');
        }
    },

    async getSessionStats(): Promise<{ totalSessions: number; totalMinutes: number; totalPoints: number }> {
        try {
            const sessions = await this.getSessions();
            return {
                totalSessions: sessions.length,
                totalMinutes: Math.round(sessions.reduce((sum, s) => sum + s.duration, 0) / 60),
                totalPoints: sessions.reduce((sum, s) => sum + s.pointsEarned, 0)
            };
        } catch (error) {
            console.error('Error calculating session stats:', error);
            return { totalSessions: 0, totalMinutes: 0, totalPoints: 0 };
        }
    }
};

// Enhanced Gamification storage functions
export const GamificationStorage = {
    async getGamificationData(): Promise<GamificationData | null> {
        try {
            const dataJson = await AsyncStorage.getItem(STORAGE_KEYS.GAMIFICATION);
            if (!dataJson) {
                // Initialize with default data
                const defaultData = await this.initializeGamificationData();
                return defaultData;
            }

            const data = JSON.parse(dataJson);

            if (!validateGamificationData(data)) {
                console.warn('Invalid gamification data found, reinitializing');
                return await this.initializeGamificationData();
            }

            // Convert date strings back to Date objects
            return {
                ...data,
                lastActivityDate: new Date(data.lastActivityDate),
                badges: data.badges.map((badge: any) => ({
                    ...badge,
                    unlockedAt: badge.unlockedAt ? new Date(badge.unlockedAt) : undefined,
                })),
                goals: data.goals.map((goal: any) => ({
                    ...goal,
                    completedAt: goal.completedAt ? new Date(goal.completedAt) : undefined,
                })),
            };
        } catch (error) {
            console.error('Error loading gamification data:', error);
            throw new StorageError('Failed to load gamification data', 'getGamificationData', STORAGE_KEYS.GAMIFICATION);
        }
    },

    async initializeGamificationData(): Promise<GamificationData> {
        const defaultData: GamificationData = {
            totalPoints: 0,
            currentStreak: 0,
            longestStreak: 0,
            lastActivityDate: new Date(),
            badges: this.getDefaultBadges(),
            goals: this.getDefaultGoals()
        };

        await this.saveGamificationData(defaultData);
        return defaultData;
    },

    getDefaultBadges(): Badge[] {
        return [
            {
                id: 'first_session',
                name: 'First Steps',
                description: 'Complete your first recording session',
                icon: 'star',
                progress: 0,
                maxProgress: 1
            },
            {
                id: 'streak_3',
                name: 'Getting Started',
                description: 'Maintain a 3-day streak',
                icon: 'flame',
                progress: 0,
                maxProgress: 3
            },
            {
                id: 'streak_7',
                name: 'Week Warrior',
                description: 'Maintain a 7-day streak',
                icon: 'trophy',
                progress: 0,
                maxProgress: 7
            },
            {
                id: 'sessions_10',
                name: 'Contributor',
                description: 'Complete 10 recording sessions',
                icon: 'medal',
                progress: 0,
                maxProgress: 10
            },
            {
                id: 'sessions_50',
                name: 'Dedicated',
                description: 'Complete 50 recording sessions',
                icon: 'crown',
                progress: 0,
                maxProgress: 50
            }
        ];
    },

    getDefaultGoals(): Goal[] {
        return [
            {
                id: 'daily_sessions',
                type: 'daily',
                target: 3,
                current: 0,
                description: 'Complete 3 recording sessions today',
                pointsReward: 50
            },
            {
                id: 'weekly_sessions',
                type: 'weekly',
                target: 15,
                current: 0,
                description: 'Complete 15 recording sessions this week',
                pointsReward: 200
            }
        ];
    },

    async saveGamificationData(data: GamificationData): Promise<void> {
        try {
            if (!validateGamificationData(data)) {
                throw new StorageError('Invalid gamification data', 'saveGamificationData');
            }

            const dataJson = JSON.stringify(data);
            await AsyncStorage.setItem(STORAGE_KEYS.GAMIFICATION, dataJson);
        } catch (error) {
            if (error instanceof StorageError) throw error;
            console.error('Error saving gamification data:', error);
            throw new StorageError('Failed to save gamification data', 'saveGamificationData', STORAGE_KEYS.GAMIFICATION);
        }
    },

    async updatePoints(points: number): Promise<void> {
        try {
            const data = await this.getGamificationData();
            if (data) {
                data.totalPoints = Math.max(0, points); // Ensure points don't go negative
                await this.saveGamificationData(data);
            }
        } catch (error) {
            console.error('Error updating points:', error);
            throw new StorageError('Failed to update points', 'updatePoints');
        }
    },

    async addPoints(pointsToAdd: number): Promise<number> {
        try {
            const data = await this.getGamificationData();
            if (data) {
                data.totalPoints += pointsToAdd;
                await this.saveGamificationData(data);
                return data.totalPoints;
            }
            return 0;
        } catch (error) {
            console.error('Error adding points:', error);
            throw new StorageError('Failed to add points', 'addPoints');
        }
    },

    async updateStreak(streak: number): Promise<void> {
        try {
            const data = await this.getGamificationData();
            if (data) {
                data.currentStreak = Math.max(0, streak);
                data.lastActivityDate = new Date();
                if (streak > data.longestStreak) {
                    data.longestStreak = streak;
                }
                await this.saveGamificationData(data);
            }
        } catch (error) {
            console.error('Error updating streak:', error);
            throw new StorageError('Failed to update streak', 'updateStreak');
        }
    },

    async unlockBadge(badgeId: string): Promise<boolean> {
        try {
            const data = await this.getGamificationData();
            if (data) {
                const badge = data.badges.find(b => b.id === badgeId);
                if (badge && !badge.unlockedAt) {
                    badge.unlockedAt = new Date();
                    await this.saveGamificationData(data);
                    return true;
                }
            }
            return false;
        } catch (error) {
            console.error('Error unlocking badge:', error);
            throw new StorageError('Failed to unlock badge', 'unlockBadge', badgeId);
        }
    },

    async updateBadgeProgress(badgeId: string, progress: number): Promise<void> {
        try {
            const data = await this.getGamificationData();
            if (data) {
                const badge = data.badges.find(b => b.id === badgeId);
                if (badge) {
                    badge.progress = Math.min(progress, badge.maxProgress || progress);

                    // Auto-unlock if progress reaches max
                    if (badge.maxProgress && badge.progress >= badge.maxProgress && !badge.unlockedAt) {
                        badge.unlockedAt = new Date();
                    }

                    await this.saveGamificationData(data);
                }
            }
        } catch (error) {
            console.error('Error updating badge progress:', error);
            throw new StorageError('Failed to update badge progress', 'updateBadgeProgress', badgeId);
        }
    },

    async updateGoalProgress(goalId: string, progress: number): Promise<void> {
        try {
            const data = await this.getGamificationData();
            if (data) {
                const goal = data.goals.find(g => g.id === goalId);
                if (goal) {
                    goal.current = Math.min(progress, goal.target);

                    // Auto-complete if progress reaches target
                    if (goal.current >= goal.target && !goal.completedAt) {
                        goal.completedAt = new Date();
                    }

                    await this.saveGamificationData(data);
                }
            }
        } catch (error) {
            console.error('Error updating goal progress:', error);
            throw new StorageError('Failed to update goal progress', 'updateGoalProgress', goalId);
        }
    }
};

// Enhanced User preferences storage functions
export const PreferencesStorage = {
    async getPreferences(): Promise<UserPreferences> {
        try {
            const prefsJson = await AsyncStorage.getItem(STORAGE_KEYS.USER_PREFERENCES);

            if (!prefsJson) {
                // Initialize with default preferences
                const defaultPrefs = this.getDefaultPreferences();
                await this.savePreferences(defaultPrefs);
                return defaultPrefs;
            }

            const prefs = JSON.parse(prefsJson);

            if (!validateUserPreferences(prefs)) {
                console.warn('Invalid user preferences found, using defaults');
                const defaultPrefs = this.getDefaultPreferences();
                await this.savePreferences(defaultPrefs);
                return defaultPrefs;
            }

            return prefs;
        } catch (error) {
            console.error('Error loading preferences:', error);
            throw new StorageError('Failed to load preferences', 'getPreferences', STORAGE_KEYS.USER_PREFERENCES);
        }
    },

    getDefaultPreferences(): UserPreferences {
        return {
            dailyGoalTarget: 3,
            notifications: {
                dailyReminders: true,
                streakReminders: true,
                goalAchievements: true,
                newFeatures: false
            },
            theme: 'system',
            dataSharing: {
                allowAnonymousSharing: true,
                allowResearchUse: true,
                allowCommercialUse: false
            }
        };
    },

    async savePreferences(preferences: UserPreferences): Promise<void> {
        try {
            if (!validateUserPreferences(preferences)) {
                throw new StorageError('Invalid preferences data', 'savePreferences');
            }

            const prefsJson = JSON.stringify(preferences);
            await AsyncStorage.setItem(STORAGE_KEYS.USER_PREFERENCES, prefsJson);
        } catch (error) {
            if (error instanceof StorageError) throw error;
            console.error('Error saving preferences:', error);
            throw new StorageError('Failed to save preferences', 'savePreferences', STORAGE_KEYS.USER_PREFERENCES);
        }
    },

    async updatePreference<K extends keyof UserPreferences>(
        key: K,
        value: UserPreferences[K]
    ): Promise<void> {
        try {
            const preferences = await this.getPreferences();
            preferences[key] = value;
            await this.savePreferences(preferences);
        } catch (error) {
            console.error('Error updating preference:', error);
            throw new StorageError('Failed to update preference', 'updatePreference', key as string);
        }
    },

    async updateNotificationSetting(
        setting: keyof UserPreferences['notifications'],
        value: boolean
    ): Promise<void> {
        try {
            const preferences = await this.getPreferences();
            preferences.notifications[setting] = value;
            await this.savePreferences(preferences);
        } catch (error) {
            console.error('Error updating notification setting:', error);
            throw new StorageError('Failed to update notification setting', 'updateNotificationSetting', setting);
        }
    },

    async updateDataSharingSetting(
        setting: keyof UserPreferences['dataSharing'],
        value: boolean
    ): Promise<void> {
        try {
            const preferences = await this.getPreferences();
            preferences.dataSharing[setting] = value;
            await this.savePreferences(preferences);
        } catch (error) {
            console.error('Error updating data sharing setting:', error);
            throw new StorageError('Failed to update data sharing setting', 'updateDataSharingSetting', setting);
        }
    }
};

// User data storage functions
export const UserStorage = {
    async getUserData(): Promise<User | null> {
        try {
            const userJson = await AsyncStorage.getItem(STORAGE_KEYS.USER_DATA);
            if (!userJson) return null;

            const user = JSON.parse(userJson);
            // Convert date strings back to Date objects
            return {
                ...user,
                createdAt: new Date(user.createdAt),
            };
        } catch (error) {
            console.error('Error loading user data:', error);
            throw new StorageError('Failed to load user data', 'getUserData', STORAGE_KEYS.USER_DATA);
        }
    },

    async saveUserData(user: User): Promise<void> {
        try {
            const userJson = JSON.stringify(user);
            await AsyncStorage.setItem(STORAGE_KEYS.USER_DATA, userJson);
        } catch (error) {
            console.error('Error saving user data:', error);
            throw new StorageError('Failed to save user data', 'saveUserData', STORAGE_KEYS.USER_DATA);
        }
    },

    async updateUserData(updates: Partial<User>): Promise<void> {
        try {
            const user = await this.getUserData();
            if (user) {
                const updatedUser = { ...user, ...updates };
                await this.saveUserData(updatedUser);
            }
        } catch (error) {
            console.error('Error updating user data:', error);
            throw new StorageError('Failed to update user data', 'updateUserData');
        }
    },

    async clearUserData(): Promise<void> {
        try {
            await AsyncStorage.removeItem(STORAGE_KEYS.USER_DATA);
        } catch (error) {
            console.error('Error clearing user data:', error);
            throw new StorageError('Failed to clear user data', 'clearUserData', STORAGE_KEYS.USER_DATA);
        }
    }
};

// Enhanced general storage utilities
export const StorageUtils = {
    async initializeStorage(): Promise<void> {
        try {
            await StorageMigration.checkAndMigrate();
        } catch (error) {
            console.error('Storage initialization failed:', error);
            throw new StorageError('Failed to initialize storage', 'initializeStorage');
        }
    },

    async clearAllData(): Promise<void> {
        try {
            await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
            console.log('All app data cleared');
        } catch (error) {
            console.error('Error clearing all data:', error);
            throw new StorageError('Failed to clear all data', 'clearAllData');
        }
    },

    async getStorageSize(): Promise<number> {
        try {
            const keys = await AsyncStorage.getAllKeys();
            const stores = await AsyncStorage.multiGet(keys);
            let totalSize = 0;

            stores.forEach(([key, value]) => {
                if (value) {
                    totalSize += value.length;
                }
            });

            return totalSize;
        } catch (error) {
            console.error('Error calculating storage size:', error);
            return 0;
        }
    },

    async exportAllData(): Promise<string> {
        try {
            const sessions = await SessionStorage.getSessions();
            const gamification = await GamificationStorage.getGamificationData();
            const preferences = await PreferencesStorage.getPreferences();
            const userData = await UserStorage.getUserData();

            const exportData = {
                sessions,
                gamification,
                preferences,
                userData,
                exportedAt: new Date().toISOString(),
                version: STORAGE_VERSION,
            };

            return JSON.stringify(exportData, null, 2);
        } catch (error) {
            console.error('Error exporting data:', error);
            throw new StorageError('Failed to export data', 'exportAllData');
        }
    },

    async importData(dataJson: string): Promise<void> {
        try {
            const data = JSON.parse(dataJson);

            // Validate import data structure
            if (!data.version || !data.exportedAt) {
                throw new StorageError('Invalid import data format', 'importData');
            }

            // Import each data type with validation
            if (data.sessions && Array.isArray(data.sessions)) {
                await SessionStorage.saveSessions(data.sessions);
            }

            if (data.gamification && validateGamificationData(data.gamification)) {
                await GamificationStorage.saveGamificationData(data.gamification);
            }

            if (data.preferences && validateUserPreferences(data.preferences)) {
                await PreferencesStorage.savePreferences(data.preferences);
            }

            if (data.userData) {
                await UserStorage.saveUserData(data.userData);
            }

            console.log('Data import completed successfully');
        } catch (error) {
            console.error('Error importing data:', error);
            throw new StorageError('Failed to import data', 'importData');
        }
    },

    async getLastSyncTime(): Promise<Date | null> {
        try {
            const lastSyncJson = await AsyncStorage.getItem(STORAGE_KEYS.LAST_SYNC);
            return lastSyncJson ? new Date(JSON.parse(lastSyncJson)) : null;
        } catch (error) {
            console.error('Error getting last sync time:', error);
            return null;
        }
    },

    async setLastSyncTime(date: Date = new Date()): Promise<void> {
        try {
            await AsyncStorage.setItem(STORAGE_KEYS.LAST_SYNC, JSON.stringify(date.toISOString()));
        } catch (error) {
            console.error('Error setting last sync time:', error);
            throw new StorageError('Failed to set last sync time', 'setLastSyncTime');
        }
    },

    async getOfflineQueue(): Promise<any[]> {
        try {
            const queueJson = await AsyncStorage.getItem(STORAGE_KEYS.OFFLINE_QUEUE);
            return queueJson ? JSON.parse(queueJson) : [];
        } catch (error) {
            console.error('Error getting offline queue:', error);
            return [];
        }
    },

    async addToOfflineQueue(item: any): Promise<void> {
        try {
            const queue = await this.getOfflineQueue();
            queue.push({
                ...item,
                timestamp: new Date().toISOString(),
                id: Date.now().toString()
            });
            await AsyncStorage.setItem(STORAGE_KEYS.OFFLINE_QUEUE, JSON.stringify(queue));
        } catch (error) {
            console.error('Error adding to offline queue:', error);
            throw new StorageError('Failed to add to offline queue', 'addToOfflineQueue');
        }
    },

    async clearOfflineQueue(): Promise<void> {
        try {
            await AsyncStorage.removeItem(STORAGE_KEYS.OFFLINE_QUEUE);
        } catch (error) {
            console.error('Error clearing offline queue:', error);
            throw new StorageError('Failed to clear offline queue', 'clearOfflineQueue');
        }
    },

    async getAppState(): Promise<any> {
        try {
            const stateJson = await AsyncStorage.getItem(STORAGE_KEYS.APP_STATE);
            return stateJson ? JSON.parse(stateJson) : {};
        } catch (error) {
            console.error('Error getting app state:', error);
            return {};
        }
    },

    async saveAppState(state: any): Promise<void> {
        try {
            await AsyncStorage.setItem(STORAGE_KEYS.APP_STATE, JSON.stringify(state));
        } catch (error) {
            console.error('Error saving app state:', error);
            throw new StorageError('Failed to save app state', 'saveAppState');
        }
    }
};

export { STORAGE_KEYS, StorageError, StorageMigration };