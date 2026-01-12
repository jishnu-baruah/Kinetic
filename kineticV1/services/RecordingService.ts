import { ActionType, IMUData, MotionSession } from '../types';
import ActionTypeService from './ActionTypeService';

export interface RecordingSession {
    id: string;
    actionType: ActionType;
    startTime: number;
    endTime?: number;
    data: IMUData[];
    isActive: boolean;
    metadata: {
        hand?: 'left' | 'right';
        finger?: 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';
        position?: 'proximal' | 'middle' | 'distal';
        notes?: string;
    };
}

export interface RecordingValidationResult {
    isValid: boolean;
    errors: string[];
    warnings: string[];
}

/**
 * Service for managing IMU recording sessions with action type validation
 */
export class RecordingService {
    private static activeSession: RecordingSession | null = null;
    private static sessionData: IMUData[] = [];
    private static dataSubscription: ((data: IMUData) => void) | null = null;

    /**
     * Validate recording prerequisites
     */
    static validateRecordingPrerequisites(
        actionType: ActionType | null,
        isDeviceConnected: boolean
    ): RecordingValidationResult {
        const errors: string[] = [];
        const warnings: string[] = [];

        // Check if action type is selected
        if (!actionType) {
            errors.push('Action type must be selected before starting recording');
        } else {
            // Validate action type structure
            if (!ActionTypeService.validateActionType(actionType)) {
                errors.push('Selected action type is invalid or corrupted');
            }

            // Warn about custom actions
            if (ActionTypeService.isCustomAction(actionType)) {
                warnings.push('Using custom action type - ensure description is accurate');
            }
        }

        // Check device connection
        if (!isDeviceConnected) {
            errors.push('Device must be connected before starting recording');
        }

        // Check if already recording
        if (this.activeSession && this.activeSession.isActive) {
            errors.push('Another recording session is already active');
        }

        return {
            isValid: errors.length === 0,
            errors,
            warnings
        };
    }

    /**
     * Start a new recording session
     */
    static startRecording(
        actionType: ActionType,
        metadata: RecordingSession['metadata'] = {},
        onDataReceived?: (data: IMUData) => void
    ): RecordingSession {
        // Validate prerequisites
        const validation = this.validateRecordingPrerequisites(actionType, true);
        if (!validation.isValid) {
            throw new Error(`Cannot start recording: ${validation.errors.join(', ')}`);
        }

        // Stop any existing session
        if (this.activeSession) {
            this.stopRecording();
        }

        // Create new session
        const sessionId = `recording_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const startTime = Date.now();

        this.activeSession = {
            id: sessionId,
            actionType: { ...actionType }, // Clone to avoid mutations
            startTime,
            data: [],
            isActive: true,
            metadata: { ...metadata }
        };

        // Reset session data
        this.sessionData = [];

        // Set up data subscription if provided
        if (onDataReceived) {
            this.dataSubscription = (data: IMUData) => {
                if (this.activeSession && this.activeSession.isActive) {
                    this.sessionData.push({ ...data });
                    this.activeSession.data = [...this.sessionData];
                    onDataReceived(data);
                }
            };
        }

        console.log(`🎬 Recording started: ${actionType.name} (${sessionId})`);
        return { ...this.activeSession };
    }

    /**
     * Add IMU data to the current recording session
     */
    static addDataPoint(data: IMUData): boolean {
        if (!this.activeSession || !this.activeSession.isActive) {
            return false;
        }

        // Validate data point
        if (!data || typeof data !== 'object') {
            console.warn('Invalid IMU data point provided');
            return false;
        }

        // Add to session data
        this.sessionData.push({ ...data });
        this.activeSession.data = [...this.sessionData];

        // Call subscription if available
        if (this.dataSubscription) {
            this.dataSubscription(data);
        }

        return true;
    }

    /**
     * Stop the current recording session
     */
    static stopRecording(): RecordingSession | null {
        if (!this.activeSession) {
            console.warn('No active recording session to stop');
            return null;
        }

        const endTime = Date.now();
        const duration = endTime - this.activeSession.startTime;

        // Finalize session
        this.activeSession.endTime = endTime;
        this.activeSession.isActive = false;
        this.activeSession.data = [...this.sessionData];

        const completedSession = { ...this.activeSession };

        console.log(`🛑 Recording stopped: ${completedSession.actionType.name} (${duration}ms, ${this.sessionData.length} data points)`);

        // Clean up
        this.activeSession = null;
        this.sessionData = [];
        this.dataSubscription = null;

        return completedSession;
    }

    /**
     * Get the current active recording session
     */
    static getActiveSession(): RecordingSession | null {
        return this.activeSession ? { ...this.activeSession } : null;
    }

    /**
     * Check if currently recording
     */
    static isRecording(): boolean {
        return this.activeSession !== null && this.activeSession.isActive;
    }

    /**
     * Get recording statistics
     */
    static getRecordingStats(): {
        isActive: boolean;
        duration: number;
        dataPoints: number;
        actionType: string | null;
    } {
        if (!this.activeSession) {
            return {
                isActive: false,
                duration: 0,
                dataPoints: 0,
                actionType: null
            };
        }

        const currentTime = Date.now();
        const duration = this.activeSession.isActive
            ? currentTime - this.activeSession.startTime
            : (this.activeSession.endTime || currentTime) - this.activeSession.startTime;

        return {
            isActive: this.activeSession.isActive,
            duration,
            dataPoints: this.sessionData.length,
            actionType: this.activeSession.actionType.name
        };
    }

    /**
     * Convert recording session to motion session format
     */
    static convertToMotionSession(
        recordingSession: RecordingSession,
        userId: string,
        additionalMetadata: Partial<MotionSession> = {}
    ): MotionSession {
        const duration = recordingSession.endTime
            ? (recordingSession.endTime - recordingSession.startTime) / 1000
            : 0;

        return {
            id: recordingSession.id,
            userId,
            hand: recordingSession.metadata.hand || 'right',
            finger: recordingSession.metadata.finger || 'index',
            position: recordingSession.metadata.position,
            duration,
            quality: 3, // Default quality, can be updated later
            pointsEarned: Math.floor(duration * 10), // Simple points calculation
            recordedAt: new Date(recordingSession.startTime),
            data: recordingSession.data,
            notes: recordingSession.metadata.notes,
            tags: [],
            actionType: recordingSession.actionType,
            ...additionalMetadata
        };
    }

    /**
     * Validate completed recording session
     */
    static validateRecordingSession(session: RecordingSession): RecordingValidationResult {
        const errors: string[] = [];
        const warnings: string[] = [];

        // Check session completeness
        if (!session.endTime) {
            errors.push('Recording session is not completed');
        }

        // Check data availability
        if (!session.data || session.data.length === 0) {
            errors.push('Recording session contains no data');
        } else {
            // Check minimum duration (e.g., at least 1 second)
            const duration = (session.endTime || Date.now()) - session.startTime;
            if (duration < 1000) {
                warnings.push('Recording duration is very short (less than 1 second)');
            }

            // Check data consistency
            const validDataPoints = session.data.filter(point =>
                point &&
                point.accelerometer &&
                point.gyroscope &&
                typeof point.accelerometer.x === 'number' &&
                typeof point.accelerometer.y === 'number' &&
                typeof point.accelerometer.z === 'number' &&
                typeof point.gyroscope.x === 'number' &&
                typeof point.gyroscope.y === 'number' &&
                typeof point.gyroscope.z === 'number'
            );

            if (validDataPoints.length < session.data.length * 0.8) {
                warnings.push('More than 20% of data points appear to be invalid');
            }
        }

        // Check action type
        if (!ActionTypeService.validateActionType(session.actionType)) {
            errors.push('Recording session has invalid action type');
        }

        return {
            isValid: errors.length === 0,
            errors,
            warnings
        };
    }

    /**
     * Cancel the current recording session
     */
    static cancelRecording(): boolean {
        if (!this.activeSession) {
            return false;
        }

        console.log(`❌ Recording cancelled: ${this.activeSession.actionType.name} (${this.activeSession.id})`);

        // Clean up
        this.activeSession = null;
        this.sessionData = [];
        this.dataSubscription = null;

        return true;
    }
}

export default RecordingService;