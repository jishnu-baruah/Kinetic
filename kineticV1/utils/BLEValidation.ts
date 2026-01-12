import { IMUData, DeviceStatus } from '../types';

/**
 * BLE Validation and Monitoring Utilities
 * 
 * Provides packet loss monitoring, connection reliability tracking,
 * and data validation for the existing BLE implementation.
 */

export interface PacketLossMetrics {
    totalPackets: number;
    lostPackets: number;
    lossPercentage: number;
    consecutiveLosses: number;
    maxConsecutiveLosses: number;
    lastPacketTime: number;
    averageInterval: number;
}

export interface ConnectionReliabilityMetrics {
    connectionAttempts: number;
    successfulConnections: number;
    connectionFailures: number;
    successRate: number;
    averageConnectionTime: number;
    disconnectionCount: number;
    totalUptime: number;
    lastConnectionTime: number;
}

export interface DataValidationResult {
    isValid: boolean;
    errors: string[];
    warnings: string[];
    quality: number; // 0-1 scale
}

export class BLEMonitor {
    private static instance: BLEMonitor;
    private packetMetrics: PacketLossMetrics;
    private connectionMetrics: ConnectionReliabilityMetrics;
    private expectedPacketInterval: number = 100; // Expected interval in ms
    private packetSequence: number = 0;
    private lastValidPacketTime: number = 0;
    private connectionStartTime: number = 0;
    private isMonitoring: boolean = false;

    private constructor() {
        this.packetMetrics = this.createInitialPacketMetrics();
        this.connectionMetrics = this.createInitialConnectionMetrics();
    }

    static getInstance(): BLEMonitor {
        if (!BLEMonitor.instance) {
            BLEMonitor.instance = new BLEMonitor();
        }
        return BLEMonitor.instance;
    }

    private createInitialPacketMetrics(): PacketLossMetrics {
        return {
            totalPackets: 0,
            lostPackets: 0,
            lossPercentage: 0,
            consecutiveLosses: 0,
            maxConsecutiveLosses: 0,
            lastPacketTime: 0,
            averageInterval: 0
        };
    }

    private createInitialConnectionMetrics(): ConnectionReliabilityMetrics {
        return {
            connectionAttempts: 0,
            successfulConnections: 0,
            connectionFailures: 0,
            successRate: 0,
            averageConnectionTime: 0,
            disconnectionCount: 0,
            totalUptime: 0,
            lastConnectionTime: 0
        };
    }

    /**
     * Start monitoring BLE connection and data flow
     */
    startMonitoring(): void {
        this.isMonitoring = true;
        this.resetPacketMetrics();
        console.log('🔍 BLE monitoring started');
    }

    /**
     * Stop monitoring
     */
    stopMonitoring(): void {
        this.isMonitoring = false;
        console.log('🔍 BLE monitoring stopped');
    }

    /**
     * Record a connection attempt
     */
    recordConnectionAttempt(): void {
        this.connectionMetrics.connectionAttempts++;
        this.connectionStartTime = Date.now();
    }

    /**
     * Record a successful connection
     */
    recordConnectionSuccess(): void {
        const connectionTime = Date.now() - this.connectionStartTime;
        this.connectionMetrics.successfulConnections++;

        // Update average connection time
        const totalConnections = this.connectionMetrics.successfulConnections;
        this.connectionMetrics.averageConnectionTime =
            (this.connectionMetrics.averageConnectionTime * (totalConnections - 1) + connectionTime) / totalConnections;

        this.connectionMetrics.successRate =
            this.connectionMetrics.successfulConnections / this.connectionMetrics.connectionAttempts;

        this.connectionMetrics.lastConnectionTime = Date.now();

        console.log(`✅ Connection successful in ${connectionTime}ms`);
    }

    /**
     * Record a connection failure
     */
    recordConnectionFailure(error?: string): void {
        this.connectionMetrics.connectionFailures++;
        this.connectionMetrics.successRate =
            this.connectionMetrics.successfulConnections / this.connectionMetrics.connectionAttempts;

        console.log(`❌ Connection failed: ${error || 'Unknown error'}`);
    }

    /**
     * Record a disconnection
     */
    recordDisconnection(): void {
        if (this.connectionMetrics.lastConnectionTime > 0) {
            const uptime = Date.now() - this.connectionMetrics.lastConnectionTime;
            this.connectionMetrics.totalUptime += uptime;
            this.connectionMetrics.disconnectionCount++;
        }

        console.log('🔌 Device disconnected');
    }

    /**
     * Process incoming IMU data packet for monitoring
     */
    processDataPacket(data: IMUData): PacketLossMetrics {
        if (!this.isMonitoring) {
            return this.packetMetrics;
        }

        const currentTime = Date.now();

        // Validate the data packet
        const validation = this.validateIMUData(data);
        if (!validation.isValid) {
            console.warn('⚠️ Invalid data packet received:', validation.errors);
            return this.packetMetrics;
        }

        // Update packet metrics
        this.packetMetrics.totalPackets++;

        // Check for packet loss based on timing
        if (this.lastValidPacketTime > 0) {
            const interval = currentTime - this.lastValidPacketTime;

            // Update average interval
            const totalPackets = this.packetMetrics.totalPackets;
            this.packetMetrics.averageInterval =
                (this.packetMetrics.averageInterval * (totalPackets - 1) + interval) / totalPackets;

            // Detect packet loss based on interval
            const expectedPackets = Math.round(interval / this.expectedPacketInterval);
            if (expectedPackets > 1) {
                const lostPackets = expectedPackets - 1;
                this.packetMetrics.lostPackets += lostPackets;
                this.packetMetrics.consecutiveLosses += lostPackets;

                if (this.packetMetrics.consecutiveLosses > this.packetMetrics.maxConsecutiveLosses) {
                    this.packetMetrics.maxConsecutiveLosses = this.packetMetrics.consecutiveLosses;
                }

                console.warn(`📦 Packet loss detected: ${lostPackets} packets lost`);
            } else {
                this.packetMetrics.consecutiveLosses = 0;
            }
        }

        this.lastValidPacketTime = currentTime;
        this.packetMetrics.lastPacketTime = currentTime;

        // Calculate loss percentage
        const totalExpectedPackets = this.packetMetrics.totalPackets + this.packetMetrics.lostPackets;
        this.packetMetrics.lossPercentage = totalExpectedPackets > 0
            ? (this.packetMetrics.lostPackets / totalExpectedPackets) * 100
            : 0;

        return this.packetMetrics;
    }

    /**
     * Validate IMU data structure and values
     */
    validateIMUData(data: IMUData): DataValidationResult {
        const errors: string[] = [];
        const warnings: string[] = [];
        let quality = 1.0;

        // Check required fields
        if (!data) {
            errors.push('Data is null or undefined');
            return { isValid: false, errors, warnings, quality: 0 };
        }

        if (!data.accelerometer) {
            errors.push('Missing accelerometer data');
        } else {
            // Validate accelerometer values
            const { x, y, z } = data.accelerometer;
            if (typeof x !== 'number' || !isFinite(x)) {
                errors.push('Invalid accelerometer X value');
            }
            if (typeof y !== 'number' || !isFinite(y)) {
                errors.push('Invalid accelerometer Y value');
            }
            if (typeof z !== 'number' || !isFinite(z)) {
                errors.push('Invalid accelerometer Z value');
            }

            // Check for reasonable accelerometer ranges (±16g)
            if (Math.abs(x) > 16 || Math.abs(y) > 16 || Math.abs(z) > 16) {
                warnings.push('Accelerometer values outside normal range');
                quality *= 0.9;
            }
        }

        if (!data.gyroscope) {
            errors.push('Missing gyroscope data');
        } else {
            // Validate gyroscope values
            const { x, y, z } = data.gyroscope;
            if (typeof x !== 'number' || !isFinite(x)) {
                errors.push('Invalid gyroscope X value');
            }
            if (typeof y !== 'number' || !isFinite(y)) {
                errors.push('Invalid gyroscope Y value');
            }
            if (typeof z !== 'number' || !isFinite(z)) {
                errors.push('Invalid gyroscope Z value');
            }

            // Check for reasonable gyroscope ranges (±2000 dps)
            if (Math.abs(x) > 2000 || Math.abs(y) > 2000 || Math.abs(z) > 2000) {
                warnings.push('Gyroscope values outside normal range');
                quality *= 0.9;
            }
        }

        // Check timestamp
        if (!data.timestamp) {
            warnings.push('Missing timestamp');
            quality *= 0.95;
        }

        // Check for stale data
        if (data.isStale) {
            warnings.push('Data marked as stale');
            quality *= 0.8;
        }

        return {
            isValid: errors.length === 0,
            errors,
            warnings,
            quality: Math.max(0, quality)
        };
    }

    /**
     * Get current packet loss metrics
     */
    getPacketMetrics(): PacketLossMetrics {
        return { ...this.packetMetrics };
    }

    /**
     * Get current connection reliability metrics
     */
    getConnectionMetrics(): ConnectionReliabilityMetrics {
        return { ...this.connectionMetrics };
    }

    /**
     * Check if connection is reliable based on metrics
     */
    isConnectionReliable(): boolean {
        const metrics = this.connectionMetrics;

        // Consider connection reliable if:
        // - Success rate > 80%
        // - Packet loss < 5%
        // - No more than 10 consecutive packet losses

        const hasGoodSuccessRate = metrics.successRate > 0.8;
        const hasLowPacketLoss = this.packetMetrics.lossPercentage < 5;
        const hasLowConsecutiveLoss = this.packetMetrics.maxConsecutiveLosses < 10;

        return hasGoodSuccessRate && hasLowPacketLoss && hasLowConsecutiveLoss;
    }

    /**
     * Get connection quality score (0-1)
     */
    getConnectionQuality(): number {
        const connectionScore = this.connectionMetrics.successRate;
        const packetScore = Math.max(0, 1 - (this.packetMetrics.lossPercentage / 100));
        const stabilityScore = Math.max(0, 1 - (this.packetMetrics.maxConsecutiveLosses / 20));

        return (connectionScore + packetScore + stabilityScore) / 3;
    }

    /**
     * Reset packet metrics
     */
    private resetPacketMetrics(): void {
        this.packetMetrics = this.createInitialPacketMetrics();
        this.lastValidPacketTime = 0;
    }

    /**
     * Reset all monitoring state (for testing purposes)
     */
    resetState(): void {
        this.packetMetrics = this.createInitialPacketMetrics();
        this.connectionMetrics = this.createInitialConnectionMetrics();
        this.lastValidPacketTime = 0;
        this.connectionStartTime = 0;
        this.isMonitoring = false;
    }

    /**
     * Get comprehensive monitoring report
     */
    getMonitoringReport(): {
        connection: ConnectionReliabilityMetrics;
        packets: PacketLossMetrics;
        quality: number;
        isReliable: boolean;
        recommendations: string[];
    } {
        const recommendations: string[] = [];

        if (this.connectionMetrics.successRate < 0.8) {
            recommendations.push('Connection success rate is low - check device proximity and interference');
        }

        if (this.packetMetrics.lossPercentage > 5) {
            recommendations.push('High packet loss detected - consider moving closer to device');
        }

        if (this.packetMetrics.maxConsecutiveLosses > 10) {
            recommendations.push('Frequent connection interruptions - check for interference sources');
        }

        if (this.packetMetrics.averageInterval > this.expectedPacketInterval * 1.5) {
            recommendations.push('Data transmission is slower than expected - device may be overloaded');
        }

        return {
            connection: this.getConnectionMetrics(),
            packets: this.getPacketMetrics(),
            quality: this.getConnectionQuality(),
            isReliable: this.isConnectionReliable(),
            recommendations
        };
    }
}

// Export singleton instance
export const bleMonitor = BLEMonitor.getInstance();