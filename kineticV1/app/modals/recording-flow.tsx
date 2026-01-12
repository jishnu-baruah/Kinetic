import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Alert,
    Animated,
    Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useBLEContext } from '../../contexts/BLEContext';
import { SectionIcon } from '../../components/SectionIcon';
import { IMUData, MotionSession, GamificationData } from '../../types';
import { SessionStorage, GamificationStorage } from '../../utils/storage';
import { sessionUploadService, UploadProgress } from '../../services/SessionUploadService';
import { WalletIntegrationService } from '../../services/WalletIntegrationService';
import { WaveformVisualization } from '../../components/WaveformVisualization';
import { phoneSensorService } from '../../services/PhoneSensorService';
import GamificationService from '../../services/GamificationService';
import { rewardsService } from '../../services/RewardsService';

// Colors from design system - updated to match STYLE.md
const colors = {
    background: '#0a0a0f',
    foreground: '#ffffff',
    card: '#1a1a1f',
    cardForeground: '#ffffff',
    primary: '#9333ea',
    primaryForeground: '#ffffff',
    accent: '#06b6d4',
    destructive: '#ef4444',
    success: '#10b981',
    warning: '#f59e0b',
    gray: {
        400: '#9ca3af',
        500: '#6b7280',
        600: '#4b5563',
        700: '#374151',
        800: '#1f2937',
    },
    purple: {
        300: '#c084fc',
        500: '#a855f7',
        600: '#9333ea',
        700: '#7c3aed',
    }
};

type RecordingStep = 'calibration' | 'recording' | 'save' | 'upload';

export default function RecordingFlowModal() {
    const params = useLocalSearchParams();
    const bleHook = useBLEContext();
    const { connectedDevice, imuData } = bleHook;

    const [currentStep, setCurrentStep] = useState<RecordingStep>('calibration');
    const [calibrationCountdown, setCalibrationCountdown] = useState(3);
    const [recordingTime, setRecordingTime] = useState(0);
    const [recordedData, setRecordedData] = useState<IMUData[]>([]);
    const [isRecording, setIsRecording] = useState(false);
    const [sessionQuality, setSessionQuality] = useState(0);
    const [savedSession, setSavedSession] = useState<MotionSession | null>(null);
    const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [uploadResult, setUploadResult] = useState<{ session_id: string; hash: string; tokenId: string } | null>(null);
    const [uploadStartTime, setUploadStartTime] = useState<number | null>(null);
    const [latestPhoneIMUData, setLatestPhoneIMUData] = useState<IMUData | null>(null);

    const calibrationTimerRef = useRef<number | null>(null);
    const recordingTimerRef = useRef<number | null>(null);
    const dataCollectionRef = useRef<IMUData[]>([]);

    // Animation values - separate animations for different steps
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const recordingPulseAnim = useRef(new Animated.Value(1)).current;

    // Extract metadata from params including action type and data source
    const sessionMetadata = {
        hand: params.hand as 'left' | 'right' || 'right',
        finger: params.finger as 'thumb' | 'index' | 'middle' | 'ring' | 'pinky' || 'index',
        deviceId: params.deviceId as string,
        deviceName: params.deviceName as string,
        dataSource: params.dataSource as 'ring' | 'phone' || 'ring',
        actionType: params.actionTypeId ? {
            id: params.actionTypeId as string,
            name: params.actionTypeName as string,
            description: params.actionTypeDescription as string,
            category: params.actionTypeCategory as 'common' | 'custom' | 'legacy',
            icon: 'finger-print' // Default icon, could be passed as param too
        } : undefined,
    };

    // Start calibration countdown when component mounts
    useEffect(() => {
        if (currentStep === 'calibration') {
            startCalibration();
        }
        return () => {
            if (calibrationTimerRef.current) {
                clearInterval(calibrationTimerRef.current);
            }
            if (recordingTimerRef.current) {
                clearInterval(recordingTimerRef.current);
            }
        };
    }, []);

    // Collect data during recording - handle both ring and phone data sources
    useEffect(() => {
        if (isRecording) {
            if (sessionMetadata.dataSource === 'ring' && imuData && !imuData.isStale) {
                console.log('Recording: Processing Ring IMU data:', {
                    accel: imuData.accelerometer,
                    gyro: imuData.gyroscope,
                    timestamp: imuData.timestamp
                });

                // Add data directly to buffer instead of using integration service
                const processedData: IMUData = {
                    ...imuData,
                    timestamp: imuData.timestamp || Date.now(),
                };

                console.log('Recording: Ring IMU data timestamp type:', typeof processedData.timestamp, 'value:', processedData.timestamp);
                dataCollectionRef.current.push(processedData);
            } else if (sessionMetadata.dataSource === 'ring' && isRecording) {
                console.log('Recording: No valid Ring IMU data', {
                    isRecording,
                    hasIMUData: !!imuData,
                    isStale: imuData?.isStale,
                    connectedDevice: !!connectedDevice,
                    rawData: imuData?.rawData
                });
            }
            // Phone sensor data is handled via the phoneSensorService callback
        }
    }, [imuData, isRecording, sessionMetadata.dataSource]);

    // Pulse animation for calibration
    useEffect(() => {
        if (currentStep === 'calibration') {
            const pulse = Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, {
                        toValue: 1.2,
                        duration: 800,
                        useNativeDriver: true,
                    }),
                    Animated.timing(pulseAnim, {
                        toValue: 1,
                        duration: 800,
                        useNativeDriver: true,
                    }),
                ])
            );
            pulse.start();
            return () => pulse.stop();
        }
    }, [currentStep]);

    // Gentle pulse animation for recording
    useEffect(() => {
        if (currentStep === 'recording') {
            const pulse = Animated.loop(
                Animated.sequence([
                    Animated.timing(recordingPulseAnim, {
                        toValue: 1.05,
                        duration: 2000,
                        useNativeDriver: true,
                    }),
                    Animated.timing(recordingPulseAnim, {
                        toValue: 1,
                        duration: 2000,
                        useNativeDriver: true,
                    }),
                ])
            );
            pulse.start();
            return () => pulse.stop();
        }
    }, [currentStep]);

    const startCalibration = () => {
        setCalibrationCountdown(3);
        calibrationTimerRef.current = setInterval(() => {
            setCalibrationCountdown((prev) => {
                if (prev <= 1) {
                    if (calibrationTimerRef.current) {
                        clearInterval(calibrationTimerRef.current);
                    }
                    startRecording();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    };

    const startRecording = () => {
        setCurrentStep('recording');
        setIsRecording(true);
        setRecordingTime(0);
        dataCollectionRef.current = []; // Clear the buffer

        if (sessionMetadata.dataSource === 'ring') {
            console.log('Recording started - using direct BLE context data');
        } else if (sessionMetadata.dataSource === 'phone') {
            console.log('Recording started - using phone sensors');

            // Start phone sensor recording
            const success = phoneSensorService.startRecording({
                samplingRate: 60, // 60Hz for phone sensors
                onDataReceived: (data: IMUData) => {
                    // Use the service's recording state instead of component state to avoid closure issues
                    if (phoneSensorService.isCurrentlyRecording()) {
                        console.log('Recording: Processing Phone IMU data:', {
                            accel: data.accelerometer,
                            gyro: data.gyroscope,
                            timestamp: data.timestamp
                        });
                        dataCollectionRef.current.push(data);
                        // Update the latest data for visualization
                        setLatestPhoneIMUData(data);
                    }
                },
                onError: (error: Error) => {
                    console.error('Phone sensor error:', error);
                    Alert.alert('Sensor Error', 'Phone sensors encountered an error. Recording stopped.');
                    stopRecording();
                }
            });

            if (!success) {
                Alert.alert('Recording Failed', 'Could not start phone sensor recording.');
                router.back();
                return;
            }
        }

        recordingTimerRef.current = setInterval(() => {
            setRecordingTime((prev) => prev + 1);
        }, 1000);
    };

    const stopRecording = () => {
        setIsRecording(false);
        if (recordingTimerRef.current) {
            clearInterval(recordingTimerRef.current);
        }

        // Stop phone sensor recording if using phone
        if (sessionMetadata.dataSource === 'phone') {
            phoneSensorService.stopRecording();
            setLatestPhoneIMUData(null);
        }

        // Get recorded data from our local buffer
        const collectedData = [...dataCollectionRef.current];
        console.log(`Recording stopped - collected ${collectedData.length} data points`);

        // Validate and calculate session quality
        const validation = validateSessionData(collectedData);
        setSessionQuality(validation.quality);
        setRecordedData(collectedData);

        if (!validation.isValid) {
            console.warn('Session quality issues:', validation.issues);
        }

        setCurrentStep('save');
    };

    const calculateSessionQuality = (data: IMUData[]): number => {
        if (data.length === 0) return 1;

        // Simple quality calculation based on data variance and duration
        const duration = recordingTime;
        const dataPoints = data.length;

        // Quality factors:
        // - Duration (longer is better, up to a point)
        // - Data consistency (more data points = better)
        // - Motion variance (some movement is good)

        let qualityScore = 1;

        // Duration factor (optimal around 10-30 seconds)
        if (duration >= 5) qualityScore += 1;
        if (duration >= 10) qualityScore += 1;
        if (duration >= 20) qualityScore += 1;
        if (duration >= 30) qualityScore += 1;

        // Data points factor
        if (dataPoints > 50) qualityScore += 1;

        return Math.min(qualityScore, 5);
    };

    const validateSessionData = (data: IMUData[]): {
        isValid: boolean;
        quality: number;
        issues: string[];
    } => {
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
            const accelVariance = calculateVariance(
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
    };

    const calculateVariance = (values: number[]): number => {
        if (values.length === 0) return 0;

        const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
        const variance = values.reduce((sum, val) => sum + (val - mean) ** 2, 0) / values.length;

        return variance;
    };

    const calculatePointsEarned = (): number => {
        const basePoints = 10;
        const qualityBonus = (sessionQuality - 1) * 2; // 0-8 bonus points
        return basePoints + qualityBonus;
    };

    const saveSession = async () => {
        try {
            // Create session directly
            const validation = validateSessionData(recordedData);
            const basePoints = 10;
            const qualityBonus = (validation.quality - 1) * 2;

            const session: MotionSession = {
                id: `session_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
                userId: 'current_user', // This would come from auth context
                hand: sessionMetadata.hand,
                finger: sessionMetadata.finger,
                duration: recordingTime,
                quality: validation.quality,
                pointsEarned: basePoints + qualityBonus,
                recordedAt: new Date(),
                data: recordedData,
                actionType: sessionMetadata.actionType, // Include action type in session
                dataSource: sessionMetadata.dataSource, // Include data source in session
            };

            console.log('🔍 Created session object:', {
                id: session.id,
                hand: session.hand,
                finger: session.finger,
                duration: session.duration,
                dataPoints: session.data.length
            });

            // Save session to storage
            await SessionStorage.addSession(session);
            console.log('✅ Session saved to storage');

            // Update gamification data
            await updateGamificationData(session);
            console.log('✅ Gamification data updated');

            // Store session for potential upload
            setSavedSession(session);
            console.log('✅ Session stored in state for upload');

            // Show success modal and navigate
            showSuccessModal(session);

        } catch (error) {
            console.error('Failed to save session:', error);
            Alert.alert('Save Failed', 'Could not save your recording session. Please try again.');
        }
    };

    const updateGamificationData = async (session: MotionSession) => {
        try {
            // Use the RewardsService to handle all reward processing and notifications
            await rewardsService.processSessionRewards(session);
            console.log('✅ Rewards processed successfully');

        } catch (error) {
            console.error('Failed to update gamification data:', error);
            // Don't throw error here, session save is more important
        }
    };

    const showSuccessModal = (session: MotionSession) => {
        // RewardsService now handles the points notification, so we just show session completion
        Alert.alert(
            '🎉 Session Recorded!',
            `Thanks for contributing 💙\n\n` +
            `${session.hand} hand — ${session.finger}\n` +
            `Duration: ${formatTime(session.duration)}\n` +
            `Signal quality: ${'⭐'.repeat(session.quality)}`,
            [
                {
                    text: 'Upload to DePIN',
                    style: 'default',
                    onPress: () => handleUploadOption(session), // Pass session directly
                },
                {
                    text: 'View My Sessions',
                    onPress: () => {
                        router.dismiss();
                        router.push('/drawer/(tabs)/activity');
                    },
                },
                {
                    text: 'Record Another',
                    style: 'cancel',
                    onPress: () => {
                        router.dismiss();
                    },
                },
            ],
            { cancelable: false }
        );
    };

    const handleUploadOption = (session?: MotionSession) => {
        console.log('🔍 Upload option clicked');

        // Use passed session or fallback to savedSession
        const sessionToUpload = session || savedSession;
        console.log('🔍 Session to upload:', !!sessionToUpload);

        if (!sessionToUpload) {
            console.log('❌ No session available for upload');
            Alert.alert('Error', 'No session data available for upload');
            return;
        }

        // Update savedSession state to ensure consistency
        if (session && session !== savedSession) {
            setSavedSession(session);
        }

        // Check if user has wallet connected
        const walletService = WalletIntegrationService.getInstance();
        const walletAddress = walletService.getWalletAddress();

        console.log('🔍 Wallet address from service:', walletAddress);
        console.log('🔍 Wallet service debug info:', walletService.getDebugInfo());

        if (!walletAddress) {
            console.log('❌ No wallet address available');
            Alert.alert(
                'Wallet Required',
                'You need to connect a wallet to upload sessions to the DePIN network.',
                [
                    { text: 'Cancel', style: 'cancel' },
                    {
                        text: 'Connect Wallet',
                        onPress: () => {
                            // Navigate to wallet connection
                            router.dismiss();
                            router.push('/drawer/(tabs)/profile');
                        }
                    }
                ]
            );
            return;
        }

        console.log('✅ Starting upload with wallet:', walletAddress);
        setCurrentStep('upload');
        setUploadStartTime(Date.now());

        // Add a small delay to ensure UI updates, then start upload
        setTimeout(() => {
            console.log('🔄 Calling startUpload function...');
            startUpload(sessionToUpload); // Pass session directly
        }, 100);
    };

    const startUpload = async (sessionToUpload?: MotionSession) => {
        console.log('🔄 startUpload function called');
        console.log('🔍 sessionToUpload parameter:', !!sessionToUpload);
        console.log('🔍 savedSession state:', !!savedSession);

        // Use passed session or fallback to savedSession
        const session = sessionToUpload || savedSession;

        if (!session) {
            console.log('❌ No session available for upload');
            console.log('❌ sessionToUpload:', sessionToUpload);
            console.log('❌ savedSession:', savedSession);
            setUploadError('No session data available for upload');
            return;
        }

        console.log('✅ Using session for upload:', session.id);

        const walletService = WalletIntegrationService.getInstance();
        const walletAddress = walletService.getWalletAddress();

        if (!walletAddress) {
            console.log('❌ No wallet address available');
            setUploadError('Wallet address not available');
            return;
        }

        try {
            setUploadError(null);
            console.log('🚀 Starting upload process...');

            // Check if API is available first
            console.log('🔍 Checking API health...');
            const isAPIHealthy = await sessionUploadService.checkAPIHealth();
            if (!isAPIHealthy) {
                console.log('❌ API health check failed');
                throw new Error('Backend API is not available. Please ensure the server is running.');
            }
            console.log('✅ API health check passed');

            // Add a timeout wrapper to prevent infinite hanging
            const uploadPromise = sessionUploadService.uploadSession(
                session,
                walletAddress,
                (progress) => {
                    console.log('📊 Upload progress:', progress);
                    setUploadProgress(progress);
                }
            );

            // Set a 60-second timeout for the entire upload process
            const timeoutPromise = new Promise<never>((_, reject) => {
                setTimeout(() => {
                    reject(new Error('Upload timeout - the upload took too long to complete'));
                }, 60000);
            });

            const result = await Promise.race([uploadPromise, timeoutPromise]);

            console.log('✅ Upload completed successfully:', result);

            // Upload successful - store result and offer minting
            setUploadResult(result);

            Alert.alert(
                'Upload Successful! 🎉',
                `Your session has been uploaded to the DePIN network and an NFT has been automatically created to prove your contribution.\n\n` +
                `Session ID: ${result.session_id}\n` +
                `Token ID: ${result.tokenId}`,
                [
                    {
                        text: 'View My Sessions',
                        onPress: () => {
                            router.dismiss();
                            router.push('/drawer/(tabs)/activity');
                        },
                    },
                    {
                        text: 'Record Another',
                        style: 'default',
                        onPress: () => {
                            router.dismiss();
                        },
                    },
                ]
            );

        } catch (error) {
            console.error('❌ Upload failed:', error);
            setUploadError(error instanceof Error ? error.message : 'Upload failed');
        }
    };

    const retryUpload = () => {
        console.log('🔄 Retry upload requested');
        setUploadError(null);
        setUploadProgress(null);
        setUploadStartTime(Date.now());
        startUpload(savedSession); // Pass the saved session
    };

    const skipUpload = () => {
        Alert.alert(
            'Skip Upload?',
            'You can always upload this session later from your sessions list.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Skip',
                    style: 'default',
                    onPress: () => {
                        router.dismiss();
                    },
                },
            ]
        );
    };

    const formatTime = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const renderCalibrationStep = () => (
        <View style={styles.stepContainer}>
            <View style={styles.stepHeader}>
                <SectionIcon name="locate" color={colors.accent} size={32} />
                <Text style={styles.stepTitle}>Calibrating 🌿</Text>
                <Text style={styles.stepSubtitle}>
                    {sessionMetadata.dataSource === 'phone'
                        ? 'Hold your phone still for a moment.'
                        : 'Hold your hand still for a moment.'}
                </Text>
            </View>

            <View style={styles.calibrationContainer}>
                <Animated.View style={[styles.countdownCircle, { transform: [{ scale: pulseAnim }] }]}>
                    <Text style={styles.countdownText}>
                        {calibrationCountdown > 0 ? calibrationCountdown : 'GO!'}
                    </Text>
                </Animated.View>
                <Text style={styles.calibrationInstructions}>
                    {calibrationCountdown > 1 ? 'Aligning sensors…' :
                        calibrationCountdown === 1 ? 'Finding baseline…' :
                            'Almost there…'}
                </Text>
            </View>
        </View>
    );

    const renderRecordingStep = () => (
        <View style={styles.stepContainer}>
            <View style={styles.stepHeader}>
                <SectionIcon name="radio-outline" color={colors.destructive} size={32} />
                <Text style={styles.stepTitle}>Recording in progress</Text>
                <Text style={styles.stepSubtitle}>
                    {sessionMetadata.dataSource === 'phone'
                        ? 'Move your phone naturally — we\'re capturing motion data.'
                        : 'Move naturally — we\'re capturing your motion.'}
                </Text>
            </View>

            <View style={styles.recordingContainer}>
                <View style={styles.timerContainer}>
                    <Text style={styles.timerText}>{formatTime(recordingTime)}</Text>
                    <Text style={styles.timerLabel}>Recording Time</Text>
                </View>

                {/* Live Motion Waveform */}
                <View style={styles.waveformContainer}>
                    <Text style={styles.waveformLabel}>Live Motion Signal</Text>
                    <WaveformVisualization
                        imuData={sessionMetadata.dataSource === 'phone' ? latestPhoneIMUData : imuData}
                        isRecording={isRecording}
                        width={Dimensions.get('window').width - 80}
                        height={140}
                    />
                </View>

                <TouchableOpacity style={styles.stopButton} onPress={stopRecording}>
                    <SectionIcon name="stop-circle-outline" color={colors.primaryForeground} size={24} />
                    <Text style={styles.stopButtonText}>Stop Recording</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderSaveStep = () => (
        <View style={styles.stepContainer}>
            <View style={styles.stepHeader}>
                <SectionIcon name="checkmark-circle-outline" color={colors.success} size={32} />
                <Text style={styles.stepTitle}>Session complete 🎉</Text>
                <Text style={styles.stepSubtitle}>
                    Review your session and save your data
                </Text>
            </View>

            <View style={styles.summaryContainer}>
                <View style={styles.summaryCard}>
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Duration:</Text>
                        <Text style={styles.summaryValue}>{formatTime(recordingTime)}</Text>
                    </View>
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Data Points:</Text>
                        <Text style={styles.summaryValue}>{recordedData.length}</Text>
                    </View>
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Quality:</Text>
                        <View style={styles.qualityContainer}>
                            {[1, 2, 3, 4, 5].map((star) => (
                                <SectionIcon
                                    key={star}
                                    name={star <= sessionQuality ? "star" : "star-outline"}
                                    color={star <= sessionQuality ? colors.warning : colors.gray[600]}
                                    size={16}
                                />
                            ))}
                        </View>
                    </View>
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Points Earned:</Text>
                        <Text style={[styles.summaryValue, styles.pointsValue]}>
                            +{calculatePointsEarned()}
                        </Text>
                    </View>
                </View>

                <TouchableOpacity style={styles.saveButton} onPress={saveSession}>
                    <SectionIcon name="save-outline" color={colors.primaryForeground} size={24} />
                    <Text style={styles.saveButtonText}>Save Session</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderUploadStep = () => (
        <View style={styles.stepContainer}>
            <View style={styles.stepHeader}>
                <SectionIcon
                    name={uploadError ? "cloud-offline-outline" : "cloud-upload-outline"}
                    color={uploadError ? colors.destructive : colors.accent}
                    size={32}
                />
                <Text style={styles.stepTitle}>
                    {uploadError ? 'Upload Failed' : 'Uploading to DePIN'}
                </Text>
                <Text style={styles.stepSubtitle}>
                    {uploadError
                        ? 'There was an issue uploading your session'
                        : 'Contributing your data to the global dataset'
                    }
                </Text>
            </View>

            {uploadError ? (
                <View style={styles.uploadErrorContainer}>
                    <View style={styles.errorCard}>
                        <Text style={styles.errorText}>{uploadError}</Text>
                    </View>

                    <View style={styles.uploadButtonsContainer}>
                        <TouchableOpacity style={styles.retryButton} onPress={retryUpload}>
                            <SectionIcon name="refresh-outline" color={colors.primaryForeground} size={20} />
                            <Text style={styles.retryButtonText}>Retry Upload</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.skipButton} onPress={skipUpload}>
                            <Text style={styles.skipButtonText}>Skip for Now</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            ) : (
                <View style={styles.uploadProgressContainer}>
                    {uploadProgress && (
                        <>
                            <View style={styles.progressBarContainer}>
                                <View style={styles.progressBarBackground}>
                                    <View
                                        style={[
                                            styles.progressBarFill,
                                            { width: `${uploadProgress.progress}%` }
                                        ]}
                                    />
                                </View>
                                <Text style={styles.progressText}>{uploadProgress.progress}%</Text>
                            </View>

                            <Text style={styles.progressMessage}>{uploadProgress.message}</Text>

                            <View style={styles.uploadStagesContainer}>
                                {['preparing', 'validating', 'uploading', 'processing', 'complete'].map((stage, index) => (
                                    <View key={stage} style={styles.uploadStage}>
                                        <View style={[
                                            styles.stageIndicator,
                                            {
                                                backgroundColor: uploadProgress.stage === stage
                                                    ? colors.accent
                                                    : index < ['preparing', 'validating', 'uploading', 'processing', 'complete'].indexOf(uploadProgress.stage)
                                                        ? colors.success
                                                        : colors.gray[600]
                                            }
                                        ]} />
                                        <Text style={[
                                            styles.stageLabel,
                                            {
                                                color: uploadProgress.stage === stage
                                                    ? colors.accent
                                                    : index < ['preparing', 'validating', 'uploading', 'processing', 'complete'].indexOf(uploadProgress.stage)
                                                        ? colors.success
                                                        : colors.gray[400]
                                            }
                                        ]}>
                                            {stage.charAt(0).toUpperCase() + stage.slice(1)}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        </>
                    )}

                    {/* Show force retry button after 30 seconds */}
                    {uploadStartTime && (Date.now() - uploadStartTime > 30000) && !uploadError && (
                        <TouchableOpacity style={styles.retryButton} onPress={retryUpload}>
                            <SectionIcon name="refresh-outline" color={colors.primaryForeground} size={20} />
                            <Text style={styles.retryButtonText}>Force Retry</Text>
                        </TouchableOpacity>
                    )}

                    <TouchableOpacity style={styles.cancelUploadButton} onPress={skipUpload}>
                        <Text style={styles.cancelUploadText}>Cancel Upload</Text>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );

    const handleCancel = () => {
        Alert.alert(
            'Cancel Recording?',
            'Are you sure you want to cancel? Your progress will be lost.',
            [
                { text: 'Continue Recording', style: 'cancel' },
                {
                    text: 'Cancel',
                    style: 'destructive',
                    onPress: () => {
                        if (calibrationTimerRef.current) {
                            clearInterval(calibrationTimerRef.current);
                        }
                        if (recordingTimerRef.current) {
                            clearInterval(recordingTimerRef.current);
                        }
                        router.dismiss();
                    },
                },
            ]
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
                    <SectionIcon name="close-outline" color={colors.gray[400]} size={24} />
                </TouchableOpacity>
                <View style={styles.deviceInfo}>
                    <Text style={styles.deviceName}>{sessionMetadata.deviceName}</Text>
                    <Text style={styles.metadataText}>
                        {sessionMetadata.hand} {sessionMetadata.finger}
                    </Text>
                </View>
                <View style={styles.placeholder} />
            </View>

            <View style={styles.content}>
                {currentStep === 'calibration' && renderCalibrationStep()}
                {currentStep === 'recording' && renderRecordingStep()}
                {currentStep === 'save' && renderSaveStep()}
                {currentStep === 'upload' && renderUploadStep()}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: colors.gray[700],
    },
    cancelButton: {
        padding: 8,
    },
    deviceInfo: {
        alignItems: 'center',
    },
    deviceName: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.foreground,
    },
    metadataText: {
        fontSize: 12,
        color: colors.gray[400],
        textTransform: 'capitalize',
    },
    placeholder: {
        width: 40,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: 20,
    },
    stepContainer: {
        alignItems: 'center',
    },
    stepHeader: {
        alignItems: 'center',
        marginBottom: 40,
    },
    stepTitle: {
        fontSize: 24,
        fontWeight: '600',
        color: colors.foreground,
        marginTop: 16,
        marginBottom: 8,
    },
    stepSubtitle: {
        fontSize: 16,
        color: colors.gray[400],
        textAlign: 'center',
        textTransform: 'capitalize',
    },
    calibrationContainer: {
        alignItems: 'center',
    },
    countdownCircle: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    countdownText: {
        fontSize: 32,
        fontWeight: 'bold',
        color: colors.primaryForeground,
    },
    calibrationInstructions: {
        fontSize: 16,
        color: colors.gray[400],
        textAlign: 'center',
    },
    recordingContainer: {
        alignItems: 'center',
        width: '100%',
    },
    timerContainer: {
        alignItems: 'center',
        marginBottom: 32,
    },
    timerText: {
        fontSize: 48,
        fontWeight: 'bold',
        color: colors.destructive,
        fontFamily: 'monospace',
    },
    timerLabel: {
        fontSize: 14,
        color: colors.gray[400],
        marginTop: 4,
    },
    waveformContainer: {
        width: '100%',
        alignItems: 'center',
        marginBottom: 24,
    },
    waveformLabel: {
        fontSize: 14,
        color: colors.gray[400],
        marginBottom: 12,
        textAlign: 'center',
    },
    recordingInstructions: {
        fontSize: 16,
        color: colors.gray[400],
        textAlign: 'center',
        marginBottom: 32,
    },
    stopButton: {
        backgroundColor: colors.destructive,
        paddingVertical: 16,
        paddingHorizontal: 32,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
    },
    stopButtonText: {
        color: colors.primaryForeground,
        fontSize: 18,
        fontWeight: '600',
        marginLeft: 8,
    },
    summaryContainer: {
        width: '100%',
        alignItems: 'center',
    },
    summaryCard: {
        backgroundColor: colors.card,
        padding: 20,
        borderRadius: 12,
        width: '100%',
        marginBottom: 32,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    summaryLabel: {
        fontSize: 16,
        color: colors.gray[400],
    },
    summaryValue: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.foreground,
    },
    qualityContainer: {
        flexDirection: 'row',
        gap: 2,
    },
    pointsValue: {
        color: colors.success,
    },
    saveButton: {
        backgroundColor: colors.primary,
        paddingVertical: 16,
        paddingHorizontal: 32,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
    },
    saveButtonText: {
        color: colors.primaryForeground,
        fontSize: 18,
        fontWeight: '600',
        marginLeft: 8,
    },
    // Upload step styles
    uploadErrorContainer: {
        width: '100%',
        alignItems: 'center',
    },
    errorCard: {
        backgroundColor: colors.card,
        padding: 20,
        borderRadius: 12,
        width: '100%',
        marginBottom: 24,
        borderWidth: 1,
        borderColor: colors.destructive,
    },
    errorText: {
        fontSize: 16,
        color: colors.destructive,
        textAlign: 'center',
        lineHeight: 22,
    },
    uploadButtonsContainer: {
        width: '100%',
        gap: 12,
    },
    retryButton: {
        backgroundColor: colors.primary,
        paddingVertical: 16,
        paddingHorizontal: 32,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    retryButtonText: {
        color: colors.primaryForeground,
        fontSize: 18,
        fontWeight: '600',
        marginLeft: 8,
    },
    skipButton: {
        paddingVertical: 16,
        paddingHorizontal: 32,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.gray[600],
        alignItems: 'center',
        justifyContent: 'center',
    },
    skipButtonText: {
        color: colors.gray[400],
        fontSize: 16,
        fontWeight: '500',
    },
    uploadProgressContainer: {
        width: '100%',
        alignItems: 'center',
    },
    progressBarContainer: {
        width: '100%',
        alignItems: 'center',
        marginBottom: 16,
    },
    progressBarBackground: {
        width: '100%',
        height: 8,
        backgroundColor: colors.gray[700],
        borderRadius: 4,
        overflow: 'hidden',
        marginBottom: 8,
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: colors.accent,
        borderRadius: 4,
    },
    progressText: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.foreground,
    },
    progressMessage: {
        fontSize: 16,
        color: colors.gray[400],
        textAlign: 'center',
        marginBottom: 24,
    },
    uploadStagesContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        marginBottom: 32,
    },
    uploadStage: {
        alignItems: 'center',
        flex: 1,
    },
    stageIndicator: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginBottom: 8,
    },
    stageLabel: {
        fontSize: 12,
        textAlign: 'center',
        textTransform: 'capitalize',
    },
    cancelUploadButton: {
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 8,
    },
    cancelUploadText: {
        color: colors.gray[400],
        fontSize: 14,
        textAlign: 'center',
    },
});