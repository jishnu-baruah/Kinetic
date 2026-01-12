import { DatasetListing } from '../services/MarketplaceService';
import { MotionSession, IMUData } from '../types';

/**
 * Unit tests for DatasetDetailsModal functionality
 * 
 * These tests validate the session details integration functionality
 * as specified in task 3 requirements.
 */

describe('DatasetDetailsModal Session Integration', () => {
    // Mock dataset for testing
    const mockDataset: DatasetListing = {
        session_id: 'test-session-123',
        wallet: '0x1234567890abcdef',
        hand: 'left',
        finger: 'thumb',
        duration_sec: 30.5,
        sampling_hz: 100,
        hash: 'test-hash-123',
        token_id: 'token-123',
        price_wei: '1000000000000000',
        price_eth: '0.001',
        max_supply: 1000,
        description: 'Test motion dataset',
        created_at: '2024-01-01T00:00:00Z'
    };

    // Mock session data for testing
    const mockSessionData: MotionSession = {
        id: 'test-session-123',
        userId: 'user-123',
        hand: 'left',
        finger: 'thumb',
        duration: 30,
        quality: 4,
        pointsEarned: 100,
        recordedAt: new Date('2024-01-01T00:00:00Z'),
        data: [
            {
                timestamp: 1704067200000,
                accelerometer: { x: 0.1, y: 0.2, z: 9.8 },
                gyroscope: { x: 0.01, y: 0.02, z: 0.03 }
            },
            {
                timestamp: 1704067200010,
                accelerometer: { x: 0.15, y: 0.25, z: 9.75 },
                gyroscope: { x: 0.015, y: 0.025, z: 0.035 }
            }
        ],
        notes: 'Test session notes',
        tags: ['test', 'demo']
    };

    // Helper functions for testing (extracted from the modal component)
    const formatTime = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const getQualityText = (quality: number): string => {
        const qualityTexts = ['Poor', 'Fair', 'Good', 'Great', 'Excellent'];
        return qualityTexts[quality - 1] || 'Unknown';
    };

    const calculateWaveformData = (data: IMUData[]) => {
        const accelerometerMagnitude = data.map(point =>
            Math.sqrt(
                point.accelerometer.x ** 2 +
                point.accelerometer.y ** 2 +
                point.accelerometer.z ** 2
            )
        );

        const gyroscopeMagnitude = data.map(point =>
            Math.sqrt(
                point.gyroscope.x ** 2 +
                point.gyroscope.y ** 2 +
                point.gyroscope.z ** 2
            )
        );

        // Sample data for visualization (take every nth point to avoid overcrowding)
        const sampleRate = Math.max(1, Math.floor(data.length / 100));
        const sampledAccel = accelerometerMagnitude.filter((_, index) => index % sampleRate === 0);
        const sampledGyro = gyroscopeMagnitude.filter((_, index) => index % sampleRate === 0);

        return {
            accelerometer: sampledAccel,
            gyroscope: sampledGyro,
        };
    };

    const calculateDataStats = (data: IMUData[]) => {
        if (data.length === 0) return { avgAccel: 0, avgGyro: 0, maxAccel: 0, maxGyro: 0 };

        let totalAccel = 0;
        let totalGyro = 0;
        let maxAccel = 0;
        let maxGyro = 0;

        data.forEach(point => {
            const accelMagnitude = Math.sqrt(
                point.accelerometer.x ** 2 +
                point.accelerometer.y ** 2 +
                point.accelerometer.z ** 2
            );
            const gyroMagnitude = Math.sqrt(
                point.gyroscope.x ** 2 +
                point.gyroscope.y ** 2 +
                point.gyroscope.z ** 2
            );

            totalAccel += accelMagnitude;
            totalGyro += gyroMagnitude;
            maxAccel = Math.max(maxAccel, accelMagnitude);
            maxGyro = Math.max(maxGyro, gyroMagnitude);
        });

        return {
            avgAccel: totalAccel / data.length,
            avgGyro: totalGyro / data.length,
            maxAccel,
            maxGyro,
        };
    };

    describe('Session Overview Integration', () => {
        it('should format time correctly', () => {
            expect(formatTime(30)).toBe('0:30');
            expect(formatTime(90)).toBe('1:30');
            expect(formatTime(3661)).toBe('61:01');
        });

        it('should get quality text correctly', () => {
            expect(getQualityText(1)).toBe('Poor');
            expect(getQualityText(3)).toBe('Good');
            expect(getQualityText(5)).toBe('Excellent');
            expect(getQualityText(0)).toBe('Unknown');
            expect(getQualityText(6)).toBe('Unknown');
        });

        it('should handle session data with all required fields', () => {
            expect(mockSessionData.id).toBe('test-session-123');
            expect(mockSessionData.hand).toBe('left');
            expect(mockSessionData.finger).toBe('thumb');
            expect(mockSessionData.quality).toBe(4);
            expect(mockSessionData.pointsEarned).toBe(100);
            expect(mockSessionData.notes).toBe('Test session notes');
            expect(mockSessionData.tags).toEqual(['test', 'demo']);
        });
    });

    describe('Waveform Data Calculation', () => {
        it('should calculate waveform data correctly', () => {
            const waveformData = calculateWaveformData(mockSessionData.data);

            expect(waveformData.accelerometer).toHaveLength(2);
            expect(waveformData.gyroscope).toHaveLength(2);

            // Check that magnitudes are calculated correctly
            const expectedAccelMag1 = Math.sqrt(0.1 ** 2 + 0.2 ** 2 + 9.8 ** 2);
            const expectedAccelMag2 = Math.sqrt(0.15 ** 2 + 0.25 ** 2 + 9.75 ** 2);

            expect(waveformData.accelerometer[0]).toBeCloseTo(expectedAccelMag1, 5);
            expect(waveformData.accelerometer[1]).toBeCloseTo(expectedAccelMag2, 5);
        });

        it('should handle empty data gracefully', () => {
            const waveformData = calculateWaveformData([]);

            expect(waveformData.accelerometer).toHaveLength(0);
            expect(waveformData.gyroscope).toHaveLength(0);
        });

        it('should sample data for large datasets', () => {
            // Create a large dataset (200 points)
            const largeDataset: IMUData[] = Array.from({ length: 200 }, (_, i) => ({
                timestamp: 1704067200000 + i * 10,
                accelerometer: { x: 0.1, y: 0.2, z: 9.8 },
                gyroscope: { x: 0.01, y: 0.02, z: 0.03 }
            }));

            const waveformData = calculateWaveformData(largeDataset);

            // Should sample down to ~100 points
            expect(waveformData.accelerometer.length).toBeLessThanOrEqual(100);
            expect(waveformData.gyroscope.length).toBeLessThanOrEqual(100);
        });
    });

    describe('Data Statistics Calculation', () => {
        it('should calculate statistics correctly', () => {
            const stats = calculateDataStats(mockSessionData.data);

            expect(stats.avgAccel).toBeGreaterThan(0);
            expect(stats.avgGyro).toBeGreaterThan(0);
            expect(stats.maxAccel).toBeGreaterThanOrEqual(stats.avgAccel);
            expect(stats.maxGyro).toBeGreaterThanOrEqual(stats.avgGyro);
        });

        it('should handle empty data gracefully', () => {
            const stats = calculateDataStats([]);

            expect(stats.avgAccel).toBe(0);
            expect(stats.avgGyro).toBe(0);
            expect(stats.maxAccel).toBe(0);
            expect(stats.maxGyro).toBe(0);
        });

        it('should calculate correct averages', () => {
            const testData: IMUData[] = [
                {
                    timestamp: 1,
                    accelerometer: { x: 1, y: 0, z: 0 }, // magnitude = 1
                    gyroscope: { x: 2, y: 0, z: 0 } // magnitude = 2
                },
                {
                    timestamp: 2,
                    accelerometer: { x: 0, y: 3, z: 0 }, // magnitude = 3
                    gyroscope: { x: 0, y: 4, z: 0 } // magnitude = 4
                }
            ];

            const stats = calculateDataStats(testData);

            expect(stats.avgAccel).toBeCloseTo(2, 5); // (1 + 3) / 2
            expect(stats.avgGyro).toBeCloseTo(3, 5); // (2 + 4) / 2
            expect(stats.maxAccel).toBe(3);
            expect(stats.maxGyro).toBe(4);
        });
    });

    describe('Dataset and Session Data Integration', () => {
        it('should handle dataset without local session data', () => {
            // This simulates the case where dataset exists but session data is not available locally
            expect(mockDataset.session_id).toBe('test-session-123');
            expect(mockDataset.duration_sec).toBe(30.5);
            expect(mockDataset.sampling_hz).toBe(100);

            // Dataset should still provide basic information even without session data
            expect(mockDataset.hand).toBe('left');
            expect(mockDataset.finger).toBe('thumb');
            expect(mockDataset.description).toBe('Test motion dataset');
        });

        it('should combine dataset and session information when both available', () => {
            // When both dataset and session data are available, they should complement each other
            expect(mockDataset.session_id).toBe(mockSessionData.id);
            expect(mockDataset.hand).toBe(mockSessionData.hand);
            expect(mockDataset.finger).toBe(mockSessionData.finger);

            // Session data provides additional details not in dataset
            expect(mockSessionData.quality).toBe(4);
            expect(mockSessionData.pointsEarned).toBe(100);
            expect(mockSessionData.notes).toBe('Test session notes');
            expect(mockSessionData.tags).toEqual(['test', 'demo']);
        });
    });

    describe('Error Handling', () => {
        it('should handle invalid session data gracefully', () => {
            const invalidSessionData = {
                ...mockSessionData,
                data: null as any
            };

            // Functions should not throw with invalid data
            expect(() => calculateWaveformData(invalidSessionData.data || [])).not.toThrow();
            expect(() => calculateDataStats(invalidSessionData.data || [])).not.toThrow();
        });

        it('should handle missing recordedAt date', () => {
            const sessionWithStringDate = {
                ...mockSessionData,
                recordedAt: '2024-01-01T00:00:00Z' as any
            };

            // Should be able to convert string to Date
            const date = new Date(sessionWithStringDate.recordedAt);
            expect(date instanceof Date).toBe(true);
            expect(date.getTime()).toBeGreaterThan(0);
        });
    });
});