import { MotionSession, GamificationData, UserPreferences, User } from '../types';
import { StorageUtils } from '../utils/storage';

// Data sync service for handling offline/online synchronization
export class DataSyncService {
    private static instance: DataSyncService;
    private syncQueue: SyncOperation[] = [];
    private isOnline: boolean = true;
    private isSyncing: boolean = false;
    private listeners: SyncListener[] = [];

    private constructor() {
        this.loadSyncQueue();
    }

    static getInstance(): DataSyncService {
        if (!DataSyncService.instance) {
            DataSyncService.instance = new DataSyncService();
        }
        return DataSyncService.instance;
    }

    // Add listener for sync events
    addListener(listener: SyncListener): void {
        this.listeners.push(listener);
    }

    // Remove listener
    removeListener(listener: SyncListener): void {
        this.listeners = this.listeners.filter(l => l !== listener);
    }

    // Notify all listeners
    private notifyListeners(event: SyncEvent): void {
        this.listeners.forEach(listener => {
            try {
                listener(event);
            } catch (error) {
                console.error('Sync listener error:', error);
            }
        });
    }

    // Set online status
    setOnlineStatus(isOnline: boolean): void {
        const wasOffline = !this.isOnline;
        this.isOnline = isOnline;

        this.notifyListeners({
            type: 'status_change',
            isOnline,
            timestamp: new Date()
        });

        // If coming back online and have pending operations, sync
        if (wasOffline && isOnline && this.syncQueue.length > 0) {
            this.processSyncQueue();
        }
    }

    // Add operation to sync queue
    async queueOperation(operation: Omit<SyncOperation, 'id' | 'timestamp' | 'retryCount'>): Promise<void> {
        const syncOperation: SyncOperation = {
            ...operation,
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            timestamp: new Date(),
            retryCount: 0
        };

        this.syncQueue.push(syncOperation);
        await this.saveSyncQueue();

        this.notifyListeners({
            type: 'operation_queued',
            operation: syncOperation,
            timestamp: new Date()
        });

        // If online, try to process immediately
        if (this.isOnline && !this.isSyncing) {
            this.processSyncQueue();
        }
    }

    // Process sync queue
    private async processSyncQueue(): Promise<void> {
        if (this.isSyncing || !this.isOnline || this.syncQueue.length === 0) {
            return;
        }

        this.isSyncing = true;
        this.notifyListeners({
            type: 'sync_started',
            timestamp: new Date()
        });

        const operations = [...this.syncQueue];
        const successfulOperations: string[] = [];
        const failedOperations: SyncOperation[] = [];

        for (const operation of operations) {
            try {
                await this.executeOperation(operation);
                successfulOperations.push(operation.id);

                this.notifyListeners({
                    type: 'operation_success',
                    operation,
                    timestamp: new Date()
                });
            } catch (error) {
                console.error('Sync operation failed:', error);

                operation.retryCount++;
                operation.lastError = error instanceof Error ? error.message : 'Unknown error';

                if (operation.retryCount < 3) {
                    failedOperations.push(operation);
                } else {
                    this.notifyListeners({
                        type: 'operation_failed',
                        operation,
                        error: operation.lastError,
                        timestamp: new Date()
                    });
                }
            }
        }

        // Remove successful operations from queue
        this.syncQueue = this.syncQueue.filter(op => !successfulOperations.includes(op.id));

        // Add failed operations back to queue for retry
        this.syncQueue.push(...failedOperations);

        await this.saveSyncQueue();

        this.isSyncing = false;
        this.notifyListeners({
            type: 'sync_completed',
            successCount: successfulOperations.length,
            failureCount: failedOperations.length,
            timestamp: new Date()
        });
    }

    // Execute a single sync operation
    private async executeOperation(operation: SyncOperation): Promise<void> {
        // In a real app, this would make API calls to sync with a remote server
        // For now, we'll simulate the sync operation

        switch (operation.type) {
            case 'session_create':
            case 'session_update':
            case 'session_delete':
                // Simulate API call delay
                await new Promise(resolve => setTimeout(resolve, 100));
                break;

            case 'gamification_update':
                await new Promise(resolve => setTimeout(resolve, 50));
                break;

            case 'preferences_update':
                await new Promise(resolve => setTimeout(resolve, 50));
                break;

            case 'user_update':
                await new Promise(resolve => setTimeout(resolve, 100));
                break;

            default:
                throw new Error(`Unknown operation type: ${operation.type}`);
        }

        // Update last sync time
        await StorageUtils.setLastSyncTime();
    }

    // Load sync queue from storage
    private async loadSyncQueue(): Promise<void> {
        try {
            this.syncQueue = await StorageUtils.getOfflineQueue();
        } catch (error) {
            console.error('Failed to load sync queue:', error);
            this.syncQueue = [];
        }
    }

    // Save sync queue to storage
    private async saveSyncQueue(): Promise<void> {
        try {
            // Clear the queue first, then add current operations
            await StorageUtils.clearOfflineQueue();
            for (const operation of this.syncQueue) {
                await StorageUtils.addToOfflineQueue(operation);
            }
        } catch (error) {
            console.error('Failed to save sync queue:', error);
        }
    }

    // Get sync status
    getSyncStatus(): SyncStatus {
        return {
            isOnline: this.isOnline,
            isSyncing: this.isSyncing,
            queueLength: this.syncQueue.length,
            lastSyncTime: null // Will be loaded from storage when needed
        };
    }

    // Force sync
    async forceSync(): Promise<void> {
        if (this.isOnline) {
            await this.processSyncQueue();
        } else {
            throw new Error('Cannot sync while offline');
        }
    }

    // Clear sync queue (for testing or reset)
    async clearSyncQueue(): Promise<void> {
        this.syncQueue = [];
        await StorageUtils.clearOfflineQueue();

        this.notifyListeners({
            type: 'queue_cleared',
            timestamp: new Date()
        });
    }
}

// Types for sync operations
export interface SyncOperation {
    id: string;
    type: 'session_create' | 'session_update' | 'session_delete' |
    'gamification_update' | 'preferences_update' | 'user_update';
    data: any;
    timestamp: Date;
    retryCount: number;
    lastError?: string;
}

export interface SyncStatus {
    isOnline: boolean;
    isSyncing: boolean;
    queueLength: number;
    lastSyncTime: Date | null;
}

export interface SyncEvent {
    type: 'status_change' | 'operation_queued' | 'operation_success' |
    'operation_failed' | 'sync_started' | 'sync_completed' | 'queue_cleared';
    timestamp: Date;
    isOnline?: boolean;
    operation?: SyncOperation;
    error?: string;
    successCount?: number;
    failureCount?: number;
}

export type SyncListener = (event: SyncEvent) => void;

// Export singleton instance
export const dataSyncService = DataSyncService.getInstance();