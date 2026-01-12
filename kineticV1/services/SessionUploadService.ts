import { MotionSession, IMUData } from '../types';
import { exportIMUDataToCSV, validateCSVFormat } from '../utils/CSVExport';

/**
 * Service for uploading motion sessions to the backend API
 * Handles CSV export, metadata formatting, and API communication
 */

// Configuration - these should be environment variables in production
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';
const UPLOAD_TIMEOUT = 30000; // 30 seconds

export interface SessionUploadMetadata {
    user_wallet: string;
    device_id: string;
    app_version: string;
    start_time: string;
    end_time: string;
    sampling_rate_hz: number;
    hand: 'left' | 'right';
    finger: 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';
    mount_position?: 'proximal' | 'middle' | 'distal';
    activity_type: 'gesture' | 'exercise' | 'free-motion' | 'other';
    user_consented: boolean;
    data_source: 'ring' | 'phone'; // New field for data source
    // Action type fields (flattened for server compatibility)
    action_type_id?: string;
    action_type_name?: string;
    action_type_description?: string;
    action_type_category?: 'common' | 'custom' | 'legacy';
    custom_action_description?: string;
    action_description?: string;
}

export interface UploadResponse {
    session_id: string;
    hash: string;
    tokenId: string;
    message: string;
}

export interface UploadError {
    error: string;
    details?: string[];
}

export interface UploadProgress {
    stage: 'preparing' | 'validating' | 'uploading' | 'processing' | 'complete';
    progress: number; // 0-100
    message: string;
}

export class SessionUploadService {
    private static instance: SessionUploadService;

    public static getInstance(): SessionUploadService {
        if (!SessionUploadService.instance) {
            SessionUploadService.instance = new SessionUploadService();
        }
        return SessionUploadService.instance;
    }

    /**
     * Upload a motion session to the backend
     */
    async uploadSession(
        session: MotionSession,
        walletAddress: string,
        onProgress?: (progress: UploadProgress) => void
    ): Promise<UploadResponse> {
        try {
            console.log('🚀 SessionUploadService: Starting upload for session:', session.id);

            // Stage 1: Preparing data
            onProgress?.({
                stage: 'preparing',
                progress: 10,
                message: 'Preparing session data...'
            });
            await new Promise(resolve => setTimeout(resolve, 500)); // Small delay for UI

            const metadata = this.createUploadMetadata(session, walletAddress);
            const csvData = exportIMUDataToCSV(session.data);
            console.log('📋 Metadata created:', metadata);
            console.log('📊 CSV data length:', csvData.length);

            // Stage 2: Validating data
            onProgress?.({
                stage: 'validating',
                progress: 25,
                message: 'Validating data format...'
            });
            await new Promise(resolve => setTimeout(resolve, 300)); // Small delay for UI

            const validation = validateCSVFormat(csvData);
            if (!validation.isValid) {
                console.error('❌ Data validation failed:', validation.errors);
                throw new Error(`Data validation failed: ${validation.errors.join(', ')}`);
            }
            console.log('✅ Data validation passed');

            // Stage 3: Uploading
            onProgress?.({
                stage: 'uploading',
                progress: 50,
                message: 'Uploading to server...'
            });

            const response = await this.performUpload(metadata, csvData);
            console.log('✅ Upload completed, response received:', response);

            // Stage 4: Processing
            onProgress?.({
                stage: 'processing',
                progress: 90,
                message: 'Processing on server...'
            });
            await new Promise(resolve => setTimeout(resolve, 500)); // Small delay for UI

            // Stage 5: Complete
            onProgress?.({
                stage: 'complete',
                progress: 100,
                message: 'Upload complete!'
            });
            await new Promise(resolve => setTimeout(resolve, 300)); // Small delay for UI

            console.log('🎉 Upload process completed successfully');
            return response;

        } catch (error) {
            console.error('❌ SessionUploadService: Upload failed:', error);
            throw error;
        }
    }

    /**
     * Create upload metadata from motion session
     */
    private createUploadMetadata(
        session: MotionSession,
        walletAddress: string
    ): SessionUploadMetadata {
        // Calculate actual sampling rate from data
        const actualSamplingRate = this.calculateSamplingRate(session.data);

        // Create start and end times from session data
        const startTime = session.data.length > 0
            ? new Date(typeof session.data[0].timestamp === 'string'
                ? parseFloat(session.data[0].timestamp.toString())
                : session.data[0].timestamp).toISOString()
            : session.recordedAt.toISOString();

        const endTime = session.data.length > 0
            ? new Date(typeof session.data[session.data.length - 1].timestamp === 'string'
                ? parseFloat(session.data[session.data.length - 1].timestamp.toString())
                : session.data[session.data.length - 1].timestamp).toISOString()
            : new Date(session.recordedAt.getTime() + session.duration * 1000).toISOString();

        // Prepare action type information
        const actionTypeData = session.actionType ? {
            id: session.actionType.id,
            name: session.actionType.name,
            description: session.actionType.description,
            category: session.actionType.category
        } : undefined;

        // Create comprehensive description including action type
        const actionDescription = session.actionType
            ? `${session.actionType.name}: ${session.actionType.description}`
            : 'Random Test Movement'; // Default for legacy sessions

        return {
            user_wallet: walletAddress,
            device_id: session.id, // Using session ID as device ID for now
            app_version: '1.0.0', // Should come from app config
            start_time: startTime,
            end_time: endTime,
            sampling_rate_hz: Math.round(actualSamplingRate),
            hand: session.hand,
            finger: session.finger,
            mount_position: session.position,
            activity_type: session.actionType?.category === 'common' ? 'gesture' : 'free-motion',
            user_consented: true, // User has already consented by recording
            data_source: session.dataSource || 'ring', // Include data source, default to ring for backward compatibility
            // Map action type to server format
            action_type_id: session.actionType?.id,
            action_type_name: session.actionType?.name,
            action_type_description: session.actionType?.description,
            action_type_category: session.actionType?.category,
            custom_action_description: session.actionType?.category === 'custom' ? session.actionType?.description : undefined,
            action_description: actionDescription
        };
    }

    /**
     * Calculate actual sampling rate from IMU data
     */
    private calculateSamplingRate(data: IMUData[]): number {
        if (data.length < 2) return 0;

        const firstTimestamp = typeof data[0].timestamp === 'string'
            ? parseFloat(data[0].timestamp.toString())
            : data[0].timestamp;
        const lastTimestamp = typeof data[data.length - 1].timestamp === 'string'
            ? parseFloat(data[data.length - 1].timestamp.toString())
            : data[data.length - 1].timestamp;

        const durationSeconds = (Number(lastTimestamp) - Number(firstTimestamp)) / 1000;
        return durationSeconds > 0 ? (data.length - 1) / durationSeconds : 0;
    }

    /**
     * Perform the actual HTTP upload
     */
    private async performUpload(
        metadata: SessionUploadMetadata,
        csvData: string
    ): Promise<UploadResponse> {
        console.log('🌐 Starting HTTP upload to:', `${API_BASE_URL}/api/sessions`);
        console.log('📋 Upload metadata:', metadata);
        console.log('📊 CSV data size:', csvData.length, 'characters');

        // Try different approaches for React Native compatibility
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT);

        try {
            console.log('📤 Sending HTTP request...');

            // Create FormData with React Native compatible approach
            const formData = new FormData();

            // Try direct string approach first (more reliable for React Native)
            console.log('🔍 Using React Native string-based FormData approach...');
            formData.append('file', csvData);
            formData.append('metadata', JSON.stringify(metadata));

            console.log('📋 FormData prepared with CSV string and metadata');
            console.log('🌐 Making request to:', `${API_BASE_URL}/api/sessions`);

            const response = await fetch(`${API_BASE_URL}/api/sessions`, {
                method: 'POST',
                body: formData,
                signal: controller.signal,
                headers: {
                    'Accept': 'application/json',
                    // Don't set Content-Type - let FormData set it with boundary
                }
            });

            clearTimeout(timeoutId);
            console.log('📥 Received response:', response.status, response.statusText);

            if (!response.ok) {
                console.error('❌ HTTP error response:', response.status);
                let errorData: UploadError;
                try {
                    errorData = await response.json();
                } catch (parseError) {
                    // If JSON parsing fails, create a generic error
                    errorData = {
                        error: `HTTP ${response.status}: ${response.statusText}`,
                        details: ['Failed to parse error response']
                    };
                }
                console.error('❌ Error details:', errorData);
                throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
            }

            console.log('✅ HTTP response OK, parsing JSON...');
            const result: UploadResponse = await response.json();
            console.log('✅ Upload response parsed:', result);
            return result;

        } catch (error) {
            clearTimeout(timeoutId);
            console.error('❌ Upload error:', error);

            if (error instanceof Error) {
                if (error.name === 'AbortError') {
                    throw new Error('Upload timeout - please check your connection and try again');
                }

                // Handle network errors specifically
                if (error.message.includes('Network request failed')) {
                    throw new Error('Network connection failed. Please check your internet connection and ensure the server is accessible from your device.');
                }

                throw error;
            }

            throw new Error('Unknown upload error occurred');
        }
    }

    /**
     * Check if the backend API is available
     */
    async checkAPIHealth(): Promise<boolean> {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);

            const response = await fetch(`${API_BASE_URL}/api/sessions?limit=1`, {
                method: 'GET',
                signal: controller.signal
            });

            clearTimeout(timeoutId);
            return response.ok;

        } catch (error) {
            console.warn('API health check failed:', error);
            return false;
        }
    }

    /**
     * Get upload statistics for debugging
     */
    getUploadStats(session: MotionSession): {
        dataPoints: number;
        duration: number;
        estimatedSize: string;
        samplingRate: number;
    } {
        const csvData = exportIMUDataToCSV(session.data);
        const sizeBytes = new Blob([csvData]).size;
        const sizeKB = Math.round(sizeBytes / 1024 * 100) / 100;

        return {
            dataPoints: session.data.length,
            duration: session.duration,
            estimatedSize: `${sizeKB} KB`,
            samplingRate: this.calculateSamplingRate(session.data)
        };
    }
}

// Export singleton instance
export const sessionUploadService = SessionUploadService.getInstance();