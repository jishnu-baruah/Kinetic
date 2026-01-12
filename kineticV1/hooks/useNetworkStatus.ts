import { useState, useEffect } from 'react';
import { dataSyncService, SyncEvent, SyncStatus } from '../services/DataSyncService';

// Hook for monitoring network status and sync state
export function useNetworkStatus() {
    const [syncStatus, setSyncStatus] = useState<SyncStatus>(dataSyncService.getSyncStatus());
    const [lastSyncEvent, setLastSyncEvent] = useState<SyncEvent | null>(null);

    useEffect(() => {
        // Update initial status
        setSyncStatus(dataSyncService.getSyncStatus());

        // Listen for sync events
        const handleSyncEvent = (event: SyncEvent) => {
            setLastSyncEvent(event);
            setSyncStatus(dataSyncService.getSyncStatus());
        };

        dataSyncService.addListener(handleSyncEvent);

        // Cleanup listener on unmount
        return () => {
            dataSyncService.removeListener(handleSyncEvent);
        };
    }, []);

    // Simulate network status changes for testing
    const setOnlineStatus = (isOnline: boolean) => {
        dataSyncService.setOnlineStatus(isOnline);
    };

    // Force sync
    const forceSync = async () => {
        try {
            await dataSyncService.forceSync();
        } catch (error) {
            console.error('Force sync failed:', error);
            throw error;
        }
    };

    // Queue an operation for sync
    const queueOperation = async (
        type: 'session_create' | 'session_update' | 'session_delete' |
            'gamification_update' | 'preferences_update' | 'user_update',
        data: any
    ) => {
        await dataSyncService.queueOperation({ type, data });
    };

    return {
        isOnline: syncStatus.isOnline,
        isSyncing: syncStatus.isSyncing,
        queueLength: syncStatus.queueLength,
        lastSyncTime: syncStatus.lastSyncTime,
        lastSyncEvent,
        setOnlineStatus,
        forceSync,
        queueOperation
    };
}

// Hook for getting just the online status
export function useOnlineStatus() {
    const { isOnline } = useNetworkStatus();
    return isOnline;
}

// Hook for getting sync queue status
export function useSyncQueue() {
    const { isSyncing, queueLength, forceSync } = useNetworkStatus();
    return { isSyncing, queueLength, forceSync };
}