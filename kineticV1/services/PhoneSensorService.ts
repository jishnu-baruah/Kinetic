import { Accelerometer, Gyroscope } from 'expo-sensors';
import { IMUData } from '../types';

export interface PhoneSensorConfig {
    samplingRate: number; // Hz
    onDataReceived: (data: IMUData) => void;
    onError: (error: Error) => void;
}

export class PhoneSensorService {
    private accelerometerSubscription: any = null;
    private gyroscopeSubscription: any = null;
    private isRecording = false;
    private startTime = 0;
    private config: PhoneSensorConfig | null = null;
    private lastAccelData: { x: number; y: number; z: number } | null = null;
    private lastGyroData: { x: number; y: number; z: number } | null = null;

    constructor() {
        // Set default update intervals (will be overridden by samplingRate)
        Accelerometer.setUpdateInterval(16); // ~60Hz default
        Gyroscope.setUpdateInterval(16); // ~60Hz default
    }

    async checkAvailability(): Promise<{ accelerometer: boolean; gyroscope: boolean }> {
        try {
            const [accelAvailable, gyroAvailable] = await Promise.all([
                Accelerometer.isAvailableAsync(),
                Gyroscope.isAvailableAsync()
            ]);

            return {
                accelerometer: accelAvailable,
                gyroscope: gyroAvailable
            };
        } catch (error) {
            console.error('Error checking sensor availability:', error);
            return { accelerometer: false, gyroscope: false };
        }
    }

    async requestPermissions(): Promise<boolean> {
        try {
            // Check if sensors are available first
            const availability = await this.checkAvailability();
            if (!availability.accelerometer || !availability.gyroscope) {
                return false;
            }

            // Request permissions for both sensors
            const [accelPermission, gyroPermission] = await Promise.all([
                Accelerometer.getPermissionsAsync(),
                Gyroscope.getPermissionsAsync()
            ]);

            // If permissions are not granted, request them
            if (accelPermission.status !== 'granted' || gyroPermission.status !== 'granted') {
                const [accelRequest, gyroRequest] = await Promise.all([
                    Accelerometer.requestPermissionsAsync(),
                    Gyroscope.requestPermissionsAsync()
                ]);

                return accelRequest.status === 'granted' && gyroRequest.status === 'granted';
            }

            return true;
        } catch (error) {
            console.error('Error requesting sensor permissions:', error);
            return false;
        }
    }

    startRecording(config: PhoneSensorConfig): boolean {
        if (this.isRecording) {
            console.warn('Recording already in progress');
            return false;
        }

        console.log('Phone sensor: Starting recording with config:', {
            samplingRate: config.samplingRate
        });

        this.config = config;
        this.isRecording = true;
        this.startTime = Date.now();
        this.lastAccelData = null;
        this.lastGyroData = null;

        // Set update interval based on desired sampling rate
        const updateInterval = Math.max(16, Math.floor(1000 / config.samplingRate));
        console.log('Phone sensor: Setting update interval to', updateInterval, 'ms');

        Accelerometer.setUpdateInterval(updateInterval);
        Gyroscope.setUpdateInterval(updateInterval);

        try {
            console.log('Phone sensor: Adding listeners...');

            // Subscribe to accelerometer
            this.accelerometerSubscription = Accelerometer.addListener((accelerometerData) => {
                this.lastAccelData = {
                    x: accelerometerData.x,
                    y: accelerometerData.y,
                    z: accelerometerData.z
                };
                this.tryEmitCombinedData();
            });

            // Subscribe to gyroscope
            this.gyroscopeSubscription = Gyroscope.addListener((gyroscopeData) => {
                this.lastGyroData = {
                    x: gyroscopeData.x,
                    y: gyroscopeData.y,
                    z: gyroscopeData.z
                };
                this.tryEmitCombinedData();
            });

            console.log('Phone sensor: Listeners added successfully');
            return true;
        } catch (error) {
            console.error('Error starting sensor recording:', error);
            this.config?.onError(error as Error);
            this.stopRecording();
            return false;
        }
    }

    private tryEmitCombinedData(): void {
        if (!this.isRecording || !this.config) return;

        // Only emit data when we have both accelerometer and gyroscope readings
        if (this.lastAccelData && this.lastGyroData) {
            const timestamp = Date.now() - this.startTime;

            const imuData: IMUData = {
                timestamp,
                accelerometer: {
                    x: this.lastAccelData.x,
                    y: this.lastAccelData.y,
                    z: this.lastAccelData.z
                },
                gyroscope: {
                    x: this.lastGyroData.x,
                    y: this.lastGyroData.y,
                    z: this.lastGyroData.z
                },
                // Add raw data for compatibility
                raw: {
                    ax: this.lastAccelData.x,
                    ay: this.lastAccelData.y,
                    az: this.lastAccelData.z,
                    gx: this.lastGyroData.x,
                    gy: this.lastGyroData.y,
                    gz: this.lastGyroData.z
                },
                lastUpdateTime: Date.now()
            };

            this.config.onDataReceived(imuData);
        }
    }

    stopRecording(): void {
        if (!this.isRecording) return;

        this.isRecording = false;
        this.config = null;
        this.lastAccelData = null;
        this.lastGyroData = null;

        // Unsubscribe from sensors
        if (this.accelerometerSubscription) {
            this.accelerometerSubscription.remove();
            this.accelerometerSubscription = null;
        }

        if (this.gyroscopeSubscription) {
            this.gyroscopeSubscription.remove();
            this.gyroscopeSubscription = null;
        }
    }

    isCurrentlyRecording(): boolean {
        return this.isRecording;
    }

    getDeviceInfo(): { id: string; name: string } {
        // Generate a device ID based on the device characteristics
        // In a real app, you might want to use expo-device or expo-constants
        const deviceId = `phone-${Date.now().toString(36)}`;
        return {
            id: deviceId,
            name: 'Phone IMU Sensors'
        };
    }

    // Calibration helper - collect baseline readings
    async calibrate(durationMs: number = 3000): Promise<{
        accelBaseline: { x: number; y: number; z: number };
        gyroBaseline: { x: number; y: number; z: number };
    }> {
        return new Promise((resolve, reject) => {
            const readings: IMUData[] = [];
            let calibrationStartTime = 0;

            const calibrationConfig: PhoneSensorConfig = {
                samplingRate: 50, // Lower rate for calibration
                onDataReceived: (data) => {
                    if (calibrationStartTime === 0) {
                        calibrationStartTime = Date.now();
                    }

                    readings.push(data);

                    if (Date.now() - calibrationStartTime >= durationMs) {
                        this.stopRecording();

                        // Calculate averages
                        const accelSum = readings.reduce(
                            (sum, reading) => ({
                                x: sum.x + reading.accelerometer.x,
                                y: sum.y + reading.accelerometer.y,
                                z: sum.z + reading.accelerometer.z
                            }),
                            { x: 0, y: 0, z: 0 }
                        );

                        const gyroSum = readings.reduce(
                            (sum, reading) => ({
                                x: sum.x + reading.gyroscope.x,
                                y: sum.y + reading.gyroscope.y,
                                z: sum.z + reading.gyroscope.z
                            }),
                            { x: 0, y: 0, z: 0 }
                        );

                        const count = readings.length;
                        resolve({
                            accelBaseline: {
                                x: accelSum.x / count,
                                y: accelSum.y / count,
                                z: accelSum.z / count
                            },
                            gyroBaseline: {
                                x: gyroSum.x / count,
                                y: gyroSum.y / count,
                                z: gyroSum.z / count
                            }
                        });
                    }
                },
                onError: (error) => {
                    this.stopRecording();
                    reject(error);
                }
            };

            if (!this.startRecording(calibrationConfig)) {
                reject(new Error('Failed to start calibration recording'));
            }
        });
    }
}

// Singleton instance
export const phoneSensorService = new PhoneSensorService();