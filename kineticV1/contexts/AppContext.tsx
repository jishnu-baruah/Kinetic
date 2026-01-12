import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { User, MotionSession, GamificationData, UserPreferences } from '../types';
import {
    SessionStorage,
    GamificationStorage,
    PreferencesStorage,
    UserStorage,
    StorageUtils,
    StorageError
} from '../utils/storage';
import { dataSyncService } from '../services/DataSyncService';

// App State Interface
interface AppState {
    user: User | null;
    sessions: MotionSession[];
    gamification: GamificationData | null;
    preferences: UserPreferences | null;
    isLoading: boolean;
    error: string | null;
    isOnline: boolean;
    lastSyncTime: Date | null;
    pendingSync: boolean;
    initialized: boolean;
}

// Action Types
type AppAction =
    | { type: 'SET_USER'; payload: User | null }
    | { type: 'SET_SESSIONS'; payload: MotionSession[] }
    | { type: 'ADD_SESSION'; payload: MotionSession }
    | { type: 'UPDATE_SESSION'; payload: { id: string; updates: Partial<MotionSession> } }
    | { type: 'DELETE_SESSION'; payload: string }
    | { type: 'SET_GAMIFICATION'; payload: GamificationData | null }
    | { type: 'UPDATE_POINTS'; payload: number }
    | { type: 'SET_PREFERENCES'; payload: UserPreferences | null }
    | { type: 'UPDATE_PREFERENCE'; payload: { key: keyof UserPreferences; value: any } }
    | { type: 'SET_LOADING'; payload: boolean }
    | { type: 'SET_ERROR'; payload: string | null }
    | { type: 'CLEAR_ERROR' }
    | { type: 'SET_ONLINE_STATUS'; payload: boolean }
    | { type: 'SET_LAST_SYNC_TIME'; payload: Date | null }
    | { type: 'SET_PENDING_SYNC'; payload: boolean }
    | { type: 'SET_INITIALIZED'; payload: boolean }
    | { type: 'SYNC_SUCCESS' }
    | { type: 'SYNC_FAILURE'; payload: string };

// Initial State
const initialState: AppState = {
    user: null,
    sessions: [],
    gamification: null,
    preferences: null,
    isLoading: false,
    error: null,
    isOnline: true,
    lastSyncTime: null,
    pendingSync: false,
    initialized: false,
};

// Reducer
function appReducer(state: AppState, action: AppAction): AppState {
    switch (action.type) {
        case 'SET_USER':
            return { ...state, user: action.payload };

        case 'SET_SESSIONS':
            return { ...state, sessions: action.payload };

        case 'ADD_SESSION':
            return {
                ...state,
                sessions: [...state.sessions, action.payload],
                pendingSync: true
            };

        case 'UPDATE_SESSION':
            return {
                ...state,
                sessions: state.sessions.map(session =>
                    session.id === action.payload.id
                        ? { ...session, ...action.payload.updates }
                        : session
                ),
                pendingSync: true
            };

        case 'DELETE_SESSION':
            return {
                ...state,
                sessions: state.sessions.filter(session => session.id !== action.payload),
                pendingSync: true
            };

        case 'SET_GAMIFICATION':
            return { ...state, gamification: action.payload };

        case 'UPDATE_POINTS':
            return {
                ...state,
                gamification: state.gamification
                    ? { ...state.gamification, totalPoints: action.payload }
                    : null,
                pendingSync: true
            };

        case 'SET_PREFERENCES':
            return { ...state, preferences: action.payload };

        case 'UPDATE_PREFERENCE':
            return {
                ...state,
                preferences: state.preferences
                    ? { ...state.preferences, [action.payload.key]: action.payload.value }
                    : null,
                pendingSync: true
            };

        case 'SET_LOADING':
            return { ...state, isLoading: action.payload };

        case 'SET_ERROR':
            return { ...state, error: action.payload };

        case 'CLEAR_ERROR':
            return { ...state, error: null };

        case 'SET_ONLINE_STATUS':
            return { ...state, isOnline: action.payload };

        case 'SET_LAST_SYNC_TIME':
            return { ...state, lastSyncTime: action.payload };

        case 'SET_PENDING_SYNC':
            return { ...state, pendingSync: action.payload };

        case 'SET_INITIALIZED':
            return { ...state, initialized: action.payload };

        case 'SYNC_SUCCESS':
            return {
                ...state,
                pendingSync: false,
                lastSyncTime: new Date(),
                error: null
            };

        case 'SYNC_FAILURE':
            return {
                ...state,
                pendingSync: false,
                error: action.payload
            };

        default:
            return state;
    }
}

// Context
interface AppContextType {
    state: AppState;
    dispatch: React.Dispatch<AppAction>;
    // Data management functions
    addSession: (session: MotionSession) => Promise<void>;
    updateSession: (id: string, updates: Partial<MotionSession>) => Promise<void>;
    deleteSession: (id: string) => Promise<void>;
    updatePoints: (points: number) => Promise<void>;
    updatePreferences: (preferences: UserPreferences) => Promise<void>;
    updatePreference: <K extends keyof UserPreferences>(key: K, value: UserPreferences[K]) => Promise<void>;
    // Error handling
    setError: (error: string | null) => void;
    clearError: () => void;
    // Sync functions
    syncData: () => Promise<void>;
    loadInitialData: () => Promise<void>;
    // Utility functions
    exportData: () => Promise<string>;
    importData: (dataJson: string) => Promise<void>;
    clearAllData: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Provider Component
interface AppProviderProps {
    children: ReactNode;
}

export function AppProvider({ children }: AppProviderProps) {
    const [state, dispatch] = useReducer(appReducer, initialState);

    // Initialize storage and load data on mount
    useEffect(() => {
        initializeApp();
    }, []);

    // Set up sync service monitoring
    useEffect(() => {
        // Initialize sync service
        dataSyncService.setOnlineStatus(true); // Assume online initially

        // Listen for sync events
        const handleSyncEvent = (event: any) => {
            switch (event.type) {
                case 'status_change':
                    dispatch({ type: 'SET_ONLINE_STATUS', payload: event.isOnline });
                    break;
                case 'sync_started':
                    dispatch({ type: 'SET_PENDING_SYNC', payload: true });
                    break;
                case 'sync_completed':
                    dispatch({ type: 'SYNC_SUCCESS' });
                    break;
                case 'operation_failed':
                    dispatch({ type: 'SYNC_FAILURE', payload: event.error || 'Sync operation failed' });
                    break;
            }
        };

        dataSyncService.addListener(handleSyncEvent);

        return () => {
            dataSyncService.removeListener(handleSyncEvent);
        };
    }, []);

    // Auto-sync when data changes and online
    useEffect(() => {
        if (state.initialized && state.isOnline && state.pendingSync) {
            const syncTimeout = setTimeout(() => {
                dataSyncService.forceSync().catch(error => {
                    console.error('Auto-sync failed:', error);
                });
            }, 1000); // Debounce sync calls

            return () => clearTimeout(syncTimeout);
        }
    }, [state.pendingSync, state.isOnline, state.initialized]);

    const initializeApp = async () => {
        try {
            dispatch({ type: 'SET_LOADING', payload: true });

            // Initialize storage system
            await StorageUtils.initializeStorage();

            // Load initial data
            await loadInitialData();

            dispatch({ type: 'SET_INITIALIZED', payload: true });
        } catch (error) {
            console.error('App initialization failed:', error);
            dispatch({ type: 'SET_ERROR', payload: 'Failed to initialize app' });
        } finally {
            dispatch({ type: 'SET_LOADING', payload: false });
        }
    };

    const loadInitialData = async () => {
        try {
            // Load all data in parallel
            const [sessions, gamification, preferences, userData, lastSyncTime] = await Promise.all([
                SessionStorage.getSessions(),
                GamificationStorage.getGamificationData(),
                PreferencesStorage.getPreferences(),
                UserStorage.getUserData(),
                StorageUtils.getLastSyncTime()
            ]);

            // Update state with loaded data
            dispatch({ type: 'SET_SESSIONS', payload: sessions });
            dispatch({ type: 'SET_GAMIFICATION', payload: gamification });
            dispatch({ type: 'SET_PREFERENCES', payload: preferences });
            dispatch({ type: 'SET_LAST_SYNC_TIME', payload: lastSyncTime });

            if (userData) {
                dispatch({ type: 'SET_USER', payload: userData });
            }

        } catch (error) {
            console.error('Failed to load initial data:', error);
            throw new StorageError('Failed to load app data', 'loadInitialData');
        }
    };

    // Data management functions with persistence and sync
    const addSession = async (session: MotionSession) => {
        try {
            // Add to storage first
            await SessionStorage.addSession(session);

            // Queue for sync
            await dataSyncService.queueOperation({
                type: 'session_create',
                data: session
            });

            // Update state
            dispatch({ type: 'ADD_SESSION', payload: session });

            // Update gamification data
            const gamificationData = await GamificationStorage.getGamificationData();
            if (gamificationData) {
                // Award points
                await GamificationStorage.addPoints(session.pointsEarned);

                // Update badge progress
                const totalSessions = state.sessions.length + 1;
                await GamificationStorage.updateBadgeProgress('sessions_10', totalSessions);
                await GamificationStorage.updateBadgeProgress('sessions_50', totalSessions);

                // Check for first session badge
                if (totalSessions === 1) {
                    await GamificationStorage.unlockBadge('first_session');
                }

                // Update daily goal progress
                const today = new Date();
                const todaySessions = await SessionStorage.getSessionsByDateRange(
                    new Date(today.getFullYear(), today.getMonth(), today.getDate()),
                    new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59)
                );
                await GamificationStorage.updateGoalProgress('daily_sessions', todaySessions.length + 1);

                // Reload gamification data
                const updatedGamification = await GamificationStorage.getGamificationData();
                dispatch({ type: 'SET_GAMIFICATION', payload: updatedGamification });

                // Queue gamification update for sync
                await dataSyncService.queueOperation({
                    type: 'gamification_update',
                    data: updatedGamification
                });
            }

        } catch (error) {
            console.error('Error adding session:', error);
            dispatch({ type: 'SET_ERROR', payload: 'Failed to save session' });
            throw error;
        }
    };

    const updateSession = async (id: string, updates: Partial<MotionSession>) => {
        try {
            await SessionStorage.updateSession(id, updates);

            // Queue for sync
            await dataSyncService.queueOperation({
                type: 'session_update',
                data: { id, updates }
            });

            dispatch({ type: 'UPDATE_SESSION', payload: { id, updates } });
        } catch (error) {
            console.error('Error updating session:', error);
            dispatch({ type: 'SET_ERROR', payload: 'Failed to update session' });
            throw error;
        }
    };

    const deleteSession = async (id: string) => {
        try {
            await SessionStorage.deleteSession(id);

            // Queue for sync
            await dataSyncService.queueOperation({
                type: 'session_delete',
                data: { id }
            });

            dispatch({ type: 'DELETE_SESSION', payload: id });
        } catch (error) {
            console.error('Error deleting session:', error);
            dispatch({ type: 'SET_ERROR', payload: 'Failed to delete session' });
            throw error;
        }
    };

    const updatePoints = async (points: number) => {
        try {
            await GamificationStorage.updatePoints(points);

            // Queue for sync
            await dataSyncService.queueOperation({
                type: 'gamification_update',
                data: { totalPoints: points }
            });

            dispatch({ type: 'UPDATE_POINTS', payload: points });
        } catch (error) {
            console.error('Error updating points:', error);
            dispatch({ type: 'SET_ERROR', payload: 'Failed to update points' });
            throw error;
        }
    };

    const updatePreferences = async (preferences: UserPreferences) => {
        try {
            await PreferencesStorage.savePreferences(preferences);

            // Queue for sync
            await dataSyncService.queueOperation({
                type: 'preferences_update',
                data: preferences
            });

            dispatch({ type: 'SET_PREFERENCES', payload: preferences });
        } catch (error) {
            console.error('Error updating preferences:', error);
            dispatch({ type: 'SET_ERROR', payload: 'Failed to update preferences' });
            throw error;
        }
    };

    const updatePreference = async <K extends keyof UserPreferences>(
        key: K,
        value: UserPreferences[K]
    ) => {
        try {
            await PreferencesStorage.updatePreference(key, value);

            // Queue for sync
            await dataSyncService.queueOperation({
                type: 'preferences_update',
                data: { [key]: value }
            });

            dispatch({ type: 'UPDATE_PREFERENCE', payload: { key, value } });
        } catch (error) {
            console.error('Error updating preference:', error);
            dispatch({ type: 'SET_ERROR', payload: 'Failed to update preference' });
            throw error;
        }
    };

    // Sync functions
    const syncData = async () => {
        try {
            await dataSyncService.forceSync();
        } catch (error) {
            console.error('Sync failed:', error);
            dispatch({ type: 'SYNC_FAILURE', payload: 'Sync failed' });
        }
    };

    // Utility functions
    const exportData = async (): Promise<string> => {
        try {
            return await StorageUtils.exportAllData();
        } catch (error) {
            console.error('Export failed:', error);
            throw new StorageError('Failed to export data', 'exportData');
        }
    };

    const importData = async (dataJson: string) => {
        try {
            dispatch({ type: 'SET_LOADING', payload: true });

            await StorageUtils.importData(dataJson);
            await loadInitialData();

            console.log('Data import completed');
        } catch (error) {
            console.error('Import failed:', error);
            dispatch({ type: 'SET_ERROR', payload: 'Failed to import data' });
            throw error;
        } finally {
            dispatch({ type: 'SET_LOADING', payload: false });
        }
    };

    const clearAllData = async () => {
        try {
            dispatch({ type: 'SET_LOADING', payload: true });

            await StorageUtils.clearAllData();

            // Reset state to initial values
            dispatch({ type: 'SET_SESSIONS', payload: [] });
            dispatch({ type: 'SET_GAMIFICATION', payload: null });
            dispatch({ type: 'SET_PREFERENCES', payload: null });
            dispatch({ type: 'SET_USER', payload: null });
            dispatch({ type: 'SET_LAST_SYNC_TIME', payload: null });

            console.log('All data cleared');
        } catch (error) {
            console.error('Clear data failed:', error);
            dispatch({ type: 'SET_ERROR', payload: 'Failed to clear data' });
            throw error;
        } finally {
            dispatch({ type: 'SET_LOADING', payload: false });
        }
    };

    // Error handling
    const setError = (error: string | null) => {
        dispatch({ type: 'SET_ERROR', payload: error });
    };

    const clearError = () => {
        dispatch({ type: 'CLEAR_ERROR' });
    };

    const contextValue: AppContextType = {
        state,
        dispatch,
        addSession,
        updateSession,
        deleteSession,
        updatePoints,
        updatePreferences,
        updatePreference,
        setError,
        clearError,
        syncData,
        loadInitialData,
        exportData,
        importData,
        clearAllData,
    };

    return (
        <AppContext.Provider value={contextValue}>
            {children}
        </AppContext.Provider>
    );
}

// Hook to use the context
export function useApp() {
    const context = useContext(AppContext);
    if (context === undefined) {
        throw new Error('useApp must be used within an AppProvider');
    }
    return context;
}

// Export types for use in other components
export type { AppState, AppAction, AppContextType };