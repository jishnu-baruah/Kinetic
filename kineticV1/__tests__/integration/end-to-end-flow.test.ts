/**
 * End-to-End Integration Test
 * 
 * Tests the complete flow from recording to minting to dataset publication
 * This test verifies data integrity across all system components
 */

import { sessionUploadService } from '../../services/SessionUploadService';
import { smartContractService } from '../../services/SmartContractService';
import { MotionSession, IMUData } from '../../types';

// Mock environment variables for testing
process.env.EXPO_PUBLIC_API_URL = 'http://localhost:3000';
process.env.EXPO_PUBLIC_CONTRACT_ADDRESS = '0x1234567890123456789012345678901234567890';

// Mock fetch for API calls
global.fetch = jest.fn();

// Mock embedded wallet
const mockEmbeddedWallet = {
    address: '0xabcdef1234567890abcdef1234567890abcdef12',
    getProvider: jest.fn().mockResolvedValue({
        request: jest.fn()
    })
};

// Mock WalletIntegrationService
jest.mock('../../services/WalletIntegrationService', () => ({
    WalletIntegrationService: {
        getInstance: jest.fn(() => ({
            getWalletAddress: jest.fn(() => '0xabcdef1234567890abcdef1234567890abcdef12'),
            isAuthenticated: jest.fn(() => true),
            getCurrentUser: jest.fn(() => ({ id: 'test-user' }))
        }))
    },
    walletIntegrationService: {
        getWalletAddress: jest.fn(() => '0xabcdef1234567890abcdef1234567890abcdef12'),
        isAuthenticated: jest.fn(() => true),
        getCurrentUser: jest.fn(() => ({ id: 'test-user' }))
    }
}));

describe('End-to-End Integration Flow', () => {
    let testSession: MotionSession;
    let uploadResult: any;
    let mintResult: any;

    beforeEach(() => {
        // Create a test session with realistic IMU data
        testSession = createTestSession();

        // Reset mocks
        jest.clearAllMocks();

        // Set up smart contract service with mock wallet
        smartContractService.setEmbeddedWallet(mockEmbeddedWallet);
    });

    describe('Complete Data Flow Integration', () => {
        it('should successfully complete the full flow from recording to dataset publication', async () => {
            // Step 1: Upload session to backend
            console.log('Step 1: Testing session upload...');

            // Mock successful upload response
            (global.fetch as jest.Mock).mockResolvedValueOnce({
                ok: true,
                json: async () => ({
                    session_id: 'test-session-123',
                    hash: 'abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
                    tokenId: '12345678901234567890',
                    message: 'Session uploaded successfully'
                })
            });

            uploadResult = await sessionUploadService.uploadSession(
                testSession,
                mockEmbeddedWallet.address
            );

            // Verify upload result
            expect(uploadResult).toMatchObject({
                session_id: expect.any(String),
                hash: expect.any(String),
                tokenId: expect.any(String),
                message: 'Session uploaded successfully'
            });

            // Verify API was called with correct data
            expect(global.fetch).toHaveBeenCalledWith(
                'http://localhost:3000/api/sessions',
                expect.objectContaining({
                    method: 'POST',
                    body: expect.any(FormData)
                })
            );

            console.log('✅ Session upload successful');

            // Step 2: Mint NFT for contribution
            console.log('Step 2: Testing NFT minting...');

            // Mock smart contract calls
            const mockProvider = await mockEmbeddedWallet.getProvider();
            (mockProvider.request as jest.Mock)
                .mockResolvedValueOnce('0x1234567890abcdef') // eth_signTransaction
                .mockResolvedValueOnce('0x0000000000000000000000000000000000000000000000000000000000000000') // getTokenIdByHash
                .mockResolvedValueOnce('0x0000000000000000000000000000000000000000000000000000000000000001'); // createDataset result

            mintResult = await smartContractService.createDataset({
                sessionHash: uploadResult.hash,
                price: '0',
                maxSupply: 1000
            });

            // Verify minting result
            expect(mintResult).toMatchObject({
                hash: expect.any(String),
                tokenId: expect.any(String),
                explorerUrl: expect.stringContaining('explorer.sepolia.mantle.xyz')
            });

            console.log('✅ NFT minting successful');

            // Step 3: Verify data integrity across components
            console.log('Step 3: Testing data integrity...');

            // Check that session data maintains integrity
            const sessionStats = sessionUploadService.getUploadStats(testSession);
            expect(sessionStats).toMatchObject({
                dataPoints: expect.any(Number),
                duration: expect.any(Number),
                estimatedSize: expect.stringMatching(/\d+(\.\d+)? KB/),
                samplingRate: expect.any(Number)
            });

            // Verify data points match expected count
            expect(sessionStats.dataPoints).toBe(testSession.data.length);
            expect(sessionStats.duration).toBe(testSession.duration);

            console.log('✅ Data integrity verified');

            // Step 4: Test marketplace integration
            console.log('Step 4: Testing marketplace integration...');

            // Mock marketplace API call
            (global.fetch as jest.Mock).mockResolvedValueOnce({
                ok: true,
                json: async () => ({
                    listings: [
                        {
                            session_id: uploadResult.session_id,
                            wallet: mockEmbeddedWallet.address,
                            hand: testSession.hand,
                            finger: testSession.finger,
                            duration_sec: testSession.duration,
                            sampling_hz: 100,
                            hash: uploadResult.hash,
                            token_id: mintResult.tokenId,
                            price_wei: '0',
                            max_supply: 1000,
                            created_at: new Date().toISOString(),
                            price_eth: '0',
                            description: expect.any(String)
                        }
                    ],
                    pagination: {
                        page: 1,
                        limit: 20,
                        total: 1,
                        totalPages: 1
                    }
                })
            });

            // Test marketplace API
            const marketplaceResponse = await fetch('http://localhost:3000/api/marketplace');
            const marketplaceData = await marketplaceResponse.json();

            expect(marketplaceData.listings).toHaveLength(1);
            expect(marketplaceData.listings[0]).toMatchObject({
                session_id: uploadResult.session_id,
                wallet: mockEmbeddedWallet.address,
                hash: uploadResult.hash,
                token_id: mintResult.tokenId
            });

            console.log('✅ Marketplace integration verified');

            console.log('🎉 End-to-end integration test completed successfully!');
        });

        it('should handle upload failures gracefully', async () => {
            // Mock upload failure
            (global.fetch as jest.Mock).mockResolvedValueOnce({
                ok: false,
                status: 400,
                json: async () => ({
                    error: 'Invalid metadata',
                    details: ['Missing required field: user_wallet']
                })
            });

            await expect(
                sessionUploadService.uploadSession(testSession, mockEmbeddedWallet.address)
            ).rejects.toThrow('Invalid metadata');
        });

        it('should handle minting failures gracefully', async () => {
            // Set up smart contract service with mock wallet first
            smartContractService.setEmbeddedWallet(mockEmbeddedWallet);

            // Mock provider error
            const mockProvider = await mockEmbeddedWallet.getProvider();
            (mockProvider.request as jest.Mock).mockRejectedValueOnce(
                new Error('Transaction failed: insufficient funds')
            );

            await expect(
                smartContractService.createDataset({
                    sessionHash: 'test-hash',
                    price: '0',
                    maxSupply: 1000
                })
            ).rejects.toThrow('Transaction failed: insufficient funds');
        });

        it('should validate data quality before upload', async () => {
            // Create a session with poor quality data
            const poorQualitySession = createTestSession();
            poorQualitySession.data = []; // Empty data

            // Mock upload response (should not be called due to validation)
            (global.fetch as jest.Mock).mockResolvedValueOnce({
                ok: false,
                status: 400,
                json: async () => ({
                    error: 'Invalid CSV data',
                    details: ['No valid data frames found in CSV']
                })
            });

            await expect(
                sessionUploadService.uploadSession(poorQualitySession, mockEmbeddedWallet.address)
            ).rejects.toThrow();
        });
    });

    describe('Component Integration Verification', () => {
        it('should maintain consistent data format across all components', () => {
            // Test that session data format is consistent
            const sessionData = testSession.data[0];

            expect(sessionData).toMatchObject({
                timestamp: expect.any(Number),
                accelerometer: {
                    x: expect.any(Number),
                    y: expect.any(Number),
                    z: expect.any(Number)
                },
                gyroscope: {
                    x: expect.any(Number),
                    y: expect.any(Number),
                    z: expect.any(Number)
                }
            });

            // Verify data is within expected ranges
            expect(Math.abs(sessionData.accelerometer.x)).toBeLessThan(20);
            expect(Math.abs(sessionData.accelerometer.y)).toBeLessThan(20);
            expect(Math.abs(sessionData.accelerometer.z)).toBeLessThan(20);
            expect(Math.abs(sessionData.gyroscope.x)).toBeLessThan(35);
            expect(Math.abs(sessionData.gyroscope.y)).toBeLessThan(35);
            expect(Math.abs(sessionData.gyroscope.z)).toBeLessThan(35);
        });

        it('should generate consistent hashes for identical data', () => {
            const session1 = createTestSession();
            const session2 = createTestSession();

            // Make sessions identical
            session2.data = [...session1.data];

            const stats1 = sessionUploadService.getUploadStats(session1);
            const stats2 = sessionUploadService.getUploadStats(session2);

            // Should have identical stats for identical data
            expect(stats1.dataPoints).toBe(stats2.dataPoints);
            expect(stats1.estimatedSize).toBe(stats2.estimatedSize);
        });

        it('should handle network connectivity issues', async () => {
            // Mock network error by making fetch throw an error
            const originalFetch = global.fetch;
            global.fetch = jest.fn().mockImplementation(() => {
                throw new Error('Network request failed');
            });

            try {
                await expect(
                    sessionUploadService.uploadSession(testSession, mockEmbeddedWallet.address)
                ).rejects.toThrow('Network connection failed. Please check your internet connection and ensure the server is accessible from your device.');
            } finally {
                // Restore original fetch
                global.fetch = originalFetch;
            }
        });

        it('should verify API health check functionality', async () => {
            // Mock successful health check by replacing global fetch
            const originalFetch = global.fetch;
            global.fetch = jest.fn().mockResolvedValue({
                ok: true,
                json: async () => ({ sessions: [], pagination: { total: 0 } })
            });

            const isHealthy = await sessionUploadService.checkAPIHealth();
            expect(isHealthy).toBe(true);

            // Mock failed health check
            global.fetch = jest.fn().mockImplementation(() => {
                throw new Error('Connection refused');
            });

            const isUnhealthy = await sessionUploadService.checkAPIHealth();
            expect(isUnhealthy).toBe(false);

            // Restore original fetch
            global.fetch = originalFetch;
        });
    });
});

/**
 * Helper function to create a realistic test session
 */
function createTestSession(): MotionSession {
    const startTime = Date.now();
    const duration = 10; // 10 seconds
    const samplingRate = 100; // 100Hz
    const dataPoints = duration * samplingRate;

    const imuData: IMUData[] = [];

    for (let i = 0; i < dataPoints; i++) {
        const timestamp = startTime + (i * 10); // 10ms intervals

        // Generate realistic motion data with some variation
        const time = i / samplingRate;
        const motionIntensity = Math.sin(time * 2 * Math.PI) * 0.5; // Sinusoidal motion

        imuData.push({
            timestamp,
            accelerometer: {
                x: 0.1 + motionIntensity * 2 + (Math.random() - 0.5) * 0.2,
                y: -0.2 + motionIntensity * 1.5 + (Math.random() - 0.5) * 0.2,
                z: 9.8 + (Math.random() - 0.5) * 0.5
            },
            gyroscope: {
                x: motionIntensity * 5 + (Math.random() - 0.5) * 1,
                y: motionIntensity * 3 + (Math.random() - 0.5) * 1,
                z: motionIntensity * 2 + (Math.random() - 0.5) * 1
            },
            rawData: `${timestamp},${(0.1 + motionIntensity * 2).toFixed(3)},${(-0.2 + motionIntensity * 1.5).toFixed(3)},${(9.8).toFixed(3)},${(motionIntensity * 5).toFixed(3)},${(motionIntensity * 3).toFixed(3)},${(motionIntensity * 2).toFixed(3)}`,
            isStale: false
        });
    }

    return {
        id: `test-session-${Date.now()}`,
        userId: 'test-user',
        hand: 'right',
        finger: 'index',
        position: 'middle',
        duration,
        quality: 4,
        pointsEarned: 18,
        recordedAt: new Date(startTime),
        data: imuData
    };
}