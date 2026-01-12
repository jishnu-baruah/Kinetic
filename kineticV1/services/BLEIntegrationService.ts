import { IMUData, MotionSession, DeviceStatus } from '../types';
import { useBLE } from '../hooks/useBLE';

/**
 * BLE Integration Service
 * 
 * This service provides a bridge between the existing BLE functionality
 * and the new navigation/UI components. It ensures seamless integration
 * of motion data recording with the enhanced user interface.
 */
export class BLEIntegrationService {
    private static instance: BLEIntegrationService;
    private bleHook: ReturnType<typeof useBLE> | null = null;
    private dataBuffer: IMUData[] = [];
    private isRecording = false;
    private recordingStartTime: number = 0;
    private onDataCallback?: (data: IMUData) => void;
    private onStatusCallback?: (status: DeviceStatus) => void;

    private constructor() { }

    static getInstance(): BLEIntegrationService {
        if (!BLEIntegrationService.instance) {
            BLEIntegrationService.instance = new BLEIntegrationService();
        }
        return BLEIntegrationService.instance;
    }

    /**
     * Initialize the service with BLE hook
     */
    initialize(bleHook: ReturnType<typeof useBLE>) {
        if (this.bleHook !== bleHook) {
            this.bleHook = bleHook;
            console.log('BLE Integration Service initialized');
        }
    }

    /**
     * Get current device connection status
     */
    getDeviceStatus(): DeviceStatus {
        if (!this.bleHook) {
            return { connected: false };
        }

        return {
            connected: !!this.bleHook.connectedDevice,
            deviceId: this.bleHook.connectedDevice?.id,
            deviceName: this.bleHook.connectedDevice?.name ||
                this.bleHook.connectedDevice?.localName ||
                'Unknown Device',
            lastSeen: this.bleHook.connectedDevice ? new Date() : undefined,
        };
    }

    /**
     * Check if BLE is ready and available
     */
    isReady(): boolean {
        return this.bleHook?.isReady && !this.bleHook?.hasError || false;
    }

    /**
     * Check if currently connected to a device
     */
    isConnected(): boolean {
        return !!this.bleHook?.connectedDevice;
    }

    /**
     * Get available devices from scan
     */
    getAvailableDevices() {
        return this.bleHook?.allDevices || [];
    }

    /**
     * Check if currently scanning
     */
    isScanning(): boolean {
        return this.bleHook?.isScanning || false;
    }

    /**
     * Start scanning for devices
     */
    async startScan(): Promise<void> {
        if (!this.bleHook) {
            throw new Error('BLE service not initialized');
        }

        if (!this.bleHook.isReady) {
            throw new Error('BLE not ready');
        }

        // Request permissions first
        const hasPermissions = await this.bleHook.requestPermissions();
        if (!hasPermissions) {
            throw new Error('BLE permissions not granted');
        }

        this.bleHook.scanForPeripherals();
    }

    /**
     * Connect to a specific device
     */
    async connectToDevice(device: any): Promise<void> {
        if (!this.bleHook) {
            throw new Error('BLE service not initialized');
        }

        await this.bleHook.connectToDevice(device);

        // Notify status callback if registered
        if (this.onStatusCallback) {
            this.onStatusCallback(this.getDeviceStatus());
        }
    }

    /**
     * Disconnect from current device
     */
    async disconnect(): Promise<void> {
        if (!this.bleHook) {
            throw new Error('BLE service not initialized');
        }

        this.bleHook.disconnectFromDevice();

        // Clear recording state
        this.stopRecording();

        // Notify status callback if registered
        if (this.onStatusCallback) {
            this.onStatusCallback(this.getDeviceStatus());
        }
    }

    /**
     * Start recording motion data
     */
    startRecording(): void {
        if (!this.isConnected()) {
            throw new Error('No device connected');
        }

        this.isRecording = true;
        this.recordingStartTime = Date.now();
        this.dataBuffer = [];

        console.log('BLE Integration: Started recording motion data');
    }

    /**
     * Stop recording motion data
     */
    stopRecording(): IMUData[] {
        this.isRecording = false;
        const recordedData = [...this.dataBuffer];
        this.dataBuffer = [];

        console.log(`BLE Integration: Stopped recording, collected ${recordedData.length} data points`);
        return recordedData;
    }

    /**
     * Get current IMU data
     */
    getCurrentIMUData(): IMUData | null {
        return this.bleHook?.imuData || null;
    }

    /**
     * Process incoming IMU data
     * This should be called from the recording flow when new data arrives
     */
    processIMUData(data: IMUData): void {
        if (this.isRecording && data && !data.isStale) {
            // Add timestamp if not present
            const processedData: IMUData = {
                ...data,
                timestamp: data.timestamp || Date.now(),
            };

            this.dataBuffer.push(processedData);

            // Notify data callback if registered
            if (this.onDataCallback) {
                this.onDataCallback(processedData);
            }
        }
    }

    /**
     * Register callback for real-time data updates
     */
    onDataReceived(callback: (data: IMUData) => void): void {
        this.onDataCallback = callback;
    }

    /**
     * Register callback for device status updates
     */
    onStatusChanged(callback: (status: DeviceStatus) => void): void {
        this.onStatusCallback = callback;
    }

    /**
     * Get recording statistics
     */
    getRecordingStats(): {
        isRecording: boolean;
        duration: number;
        dataPoints: number;
        startTime: number;
    } {
        return {
            isRecording: this.isRecording,
            duration: this.isRecording ? Math.floor((Date.now() - this.recordingStartTime) / 1000) : 0,
            dataPoints: this.dataBuffer.length,
            startTime: this.recordingStartTime,
        };
    }

    /**
     * Validate session data quality
     */
    validateSessionData(data: IMUData[]): {
        isValid: boolean;
        quality: number;
        issues: string[];
    } {
        const issues: string[] = [];
        let quality = 5; // Start with perfect quality

        // Check minimum data points
        if (data.length < 10) {
            issues.push('Insufficient data points');
            quality = Math.max(1, quality - 2);
        }

        // Check for data consistency
        const validDataPoints = data.filter(d =>
            d.accelerometer &&
            d.gyroscope &&
            typeof d.accelerometer.x === 'number' &&
            typeof d.accelerometer.y === 'number' &&
            typeof d.accelerometer.z === 'number' &&
            typeof d.gyroscope.x === 'number' &&
            typeof d.gyroscope.y === 'number' &&
            typeof d.gyroscope.z === 'number'
        );

        const validRatio = validDataPoints.length / data.length;
        if (validRatio < 0.9) {
            issues.push('Data quality issues detected');
            quality = Math.max(1, quality - 1);
        }

        // Check for motion variance (some movement is good)
        if (validDataPoints.length > 0) {
            const accelVariance = this.calculateVariance(
                validDataPoints.map(d => Math.sqrt(
                    d.accelerometer.x ** 2 +
                    d.accelerometer.y ** 2 +
                    d.accelerometer.z ** 2
                ))
            );

            if (accelVariance < 0.01) {
                issues.push('Very little motion detected');
                quality = Math.max(1, quality - 1);
            }
        }

        return {
            isValid: issues.length === 0 || quality >= 3,
            quality: Math.max(1, Math.min(5, quality)),
            issues,
        };
    }

    /**
     * Calculate variance for quality assessment
     */
    private calculateVariance(values: number[]): number {
        if (values.length === 0) return 0;

        const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
        const variance = values.reduce((sum, val) => sum + (val - mean) ** 2, 0) / values.length;

        return variance;
    }

    /**
     * Create a motion session from recorded data
     */
    createMotionSession(
        metadata: {
            hand: 'left' | 'right';
            finger: 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';
            userId: string;
        },
        recordedData: IMUData[],
        duration: number
    ): MotionSession {
        const validation = this.validateSessionData(recordedData);
        const basePoints = 10;
        const qualityBonus = (validation.quality - 1) * 2;

        return {
            id: `session_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
            userId: metadata.userId,
            hand: metadata.hand,
            finger: metadata.finger,
            duration,
            quality: validation.quality,
            pointsEarned: basePoints + qualityBonus,
            recordedAt: new Date(),
            data: recordedData,
        };
    }

    /**
     * Get debug information for troubleshooting
     */
    getDebugInfo(): any {
        return {
            isInitialized: !!this.bleHook,
            isReady: this.isReady(),
            isConnected: this.isConnected(),
            isScanning: this.isScanning(),
            isRecording: this.isRecording,
            deviceStatus: this.getDeviceStatus(),
            recordingStats: this.getRecordingStats(),
            availableDevices: this.getAvailableDevices().length,
            currentIMUData: this.getCurrentIMUData(),
        };
    }
}

// Export singleton instance
export const bleIntegrationService = BLEIntegrationService.getInstance();