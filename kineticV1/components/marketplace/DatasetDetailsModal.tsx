import React, { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    Alert,
    Animated,
    Dimensions,
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Line, Text as SvgText } from 'react-native-svg';
import Papa from 'papaparse';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { DesignSystem } from '../../constants/designSystem';
import { SectionIcon } from '../SectionIcon';
import { Button } from '../ui/Button';
import { DatasetListing } from '../../services/MarketplaceService';
import { MotionSession, IMUData } from '../../types';
import { SessionStorage } from '../../utils/storage';
import { getApiUrl } from '../../constants/apiConfig';
import { useWallet } from '../../contexts/WalletContext';

// Note: WaveformChart and CSVTable are defined later in this file
// They cannot be lazy-loaded since they're in the same module

interface DatasetDetailsModalProps {
    visible: boolean;
    dataset: DatasetListing | null;
    onClose: () => void;
    onDownload?: (dataset: DatasetListing) => void;
}

// Performance optimization constants
const MAX_CSV_ROWS_DISPLAY = 100;
const CSV_CHUNK_SIZE = 50;
const WAVEFORM_SAMPLE_RATE_DIVISOR = 100;

interface DatasetDetailsState {
    sessionData: MotionSession | null;
    csvData: CSVData | null;
    loading: boolean;
    error: string | null;
    activeTab: 'overview' | 'csv';
    tabAnimation: Animated.Value;
    csvLoading: boolean;
    csvError: string | null;
    sessionLoadAttempts: number;
    sessionRetryAvailable: boolean;
    csvLoadAttempts: number;
    csvRetryAvailable: boolean;
}

interface CSVData {
    headers: string[];
    rows: string[][];
    fileName: string;
    fileSize?: number;
    avgRowLength?: number;
    totalRows?: number;
    validRows?: number;
}

export function DatasetDetailsModal({
    visible,
    dataset,
    onClose,
    onDownload
}: DatasetDetailsModalProps) {
    const [state, setState] = useState<DatasetDetailsState>({
        sessionData: null,
        csvData: null,
        loading: false,
        error: null,
        activeTab: 'overview',
        tabAnimation: new Animated.Value(0),
        csvLoading: false,
        csvError: null,
        sessionLoadAttempts: 0,
        sessionRetryAvailable: true,
        csvLoadAttempts: 0,
        csvRetryAvailable: true
    });

    // Get wallet address for API calls
    const { walletAddress } = useWallet();

    // Memoize expensive calculations to prevent unnecessary re-computations
    const waveformData = useMemo(() => {
        if (!state.sessionData?.data) return null;
        return calculateWaveformData(state.sessionData.data);
    }, [state.sessionData?.data]);

    const dataStats = useMemo(() => {
        if (!state.sessionData?.data) return null;
        return calculateDataStats(state.sessionData.data);
    }, [state.sessionData?.data]);

    // Enhanced cleanup when modal closes - prevent memory leaks
    useEffect(() => {
        if (!visible) {
            // Cleanup state and cancel animations when modal closes
            const cleanup = () => {
                setState({
                    sessionData: null,
                    csvData: null,
                    loading: false,
                    error: null,
                    activeTab: 'overview',
                    tabAnimation: new Animated.Value(0),
                    csvLoading: false,
                    csvError: null,
                    sessionLoadAttempts: 0,
                    sessionRetryAvailable: true,
                    csvLoadAttempts: 0,
                    csvRetryAvailable: true
                });

                // Cancel any ongoing animations
                state.tabAnimation.stopAnimation();
            };

            // Use setTimeout to ensure cleanup happens after modal animation
            const timeoutId = setTimeout(cleanup, 300);
            return () => clearTimeout(timeoutId);
        }
    }, [visible]);

    // Load session data when modal opens with a dataset
    useEffect(() => {
        if (visible && dataset) {
            loadDatasetDetails();
        }
    }, [visible, dataset]);

    // Lazy load CSV data when CSV tab is accessed (performance optimization)
    useEffect(() => {
        if (visible && dataset && state.activeTab === 'csv' && !state.csvData && !state.csvLoading && !state.csvError) {
            // Debounce CSV loading to prevent rapid tab switching from triggering multiple loads
            const timeoutId = setTimeout(() => {
                loadCSVData();
            }, 100);
            return () => clearTimeout(timeoutId);
        }
    }, [visible, dataset, state.activeTab]);

    // Helper function to create timeout signal compatible with React Native
    const createTimeoutSignal = (timeoutMs: number): AbortSignal | undefined => {
        try {
            if (typeof AbortController === 'undefined') {
                console.warn('AbortController not available, requests may not timeout properly');
                return undefined;
            }

            const controller = new AbortController();
            const timeoutId = setTimeout(() => {
                controller.abort();
            }, timeoutMs);

            // Clean up timeout if signal is already aborted
            controller.signal.addEventListener('abort', () => {
                clearTimeout(timeoutId);
            });

            return controller.signal;
        } catch (error) {
            console.warn('Failed to create timeout signal:', error);
            return undefined;
        }
    };
    useEffect(() => {
        return () => {
            // Cancel any ongoing animations when component unmounts
            state.tabAnimation.stopAnimation();
        };
    }, [state.tabAnimation]);

    const loadDatasetDetails = useCallback(async () => {
        if (!dataset) return;

        setState(prev => ({
            ...prev,
            loading: true,
            error: null,
            sessionLoadAttempts: prev.sessionLoadAttempts + 1
        }));

        try {
            // Load session data from local storage
            const sessions = await SessionStorage.getSessions();

            if (!sessions || !Array.isArray(sessions)) {
                throw new Error('Unable to access local session storage. Please check your device storage permissions.');
            }

            const sessionData = sessions.find(s => s.id === dataset.session_id);

            if (sessionData) {
                // Validate session data structure
                if (!sessionData.data || !Array.isArray(sessionData.data)) {
                    throw new Error('Session data is corrupted or has invalid structure. The session may need to be re-recorded.');
                }

                if (sessionData.data.length === 0) {
                    throw new Error('Session contains no motion data. The recording may have failed.');
                }

                // Validate individual data points
                const invalidDataPoints = sessionData.data.filter(point =>
                    !point ||
                    !point.accelerometer ||
                    !point.gyroscope ||
                    typeof point.accelerometer.x !== 'number' ||
                    typeof point.accelerometer.y !== 'number' ||
                    typeof point.accelerometer.z !== 'number' ||
                    typeof point.gyroscope.x !== 'number' ||
                    typeof point.gyroscope.y !== 'number' ||
                    typeof point.gyroscope.z !== 'number'
                );

                if (invalidDataPoints.length > 0) {
                    console.warn(`Found ${invalidDataPoints.length} invalid data points in session`);

                    // If more than 50% of data is invalid, consider it corrupted
                    if (invalidDataPoints.length > sessionData.data.length * 0.5) {
                        throw new Error('Session data is severely corrupted. More than 50% of data points are invalid.');
                    }
                }

                // Ensure recordedAt is a Date object
                if (!(sessionData.recordedAt instanceof Date)) {
                    try {
                        sessionData.recordedAt = new Date(sessionData.recordedAt);
                        if (isNaN(sessionData.recordedAt.getTime())) {
                            throw new Error('Invalid date');
                        }
                    } catch (dateError) {
                        console.warn('Invalid recordedAt date, using current date');
                        sessionData.recordedAt = new Date();
                    }
                }

                // Validate other required fields
                if (typeof sessionData.quality !== 'number' || sessionData.quality < 1 || sessionData.quality > 5) {
                    console.warn('Invalid quality rating, defaulting to 3');
                    sessionData.quality = 3;
                }

                if (typeof sessionData.pointsEarned !== 'number' || sessionData.pointsEarned < 0) {
                    console.warn('Invalid points earned, defaulting to 0');
                    sessionData.pointsEarned = 0;
                }

                if (typeof sessionData.duration !== 'number' || sessionData.duration <= 0) {
                    console.warn('Invalid duration, calculating from data length');
                    sessionData.duration = sessionData.data.length / (dataset.sampling_hz || 50);
                }

                setState(prev => ({
                    ...prev,
                    sessionData,
                    loading: false,
                    error: null,
                    sessionRetryAvailable: true
                }));
            } else {
                // Session not found locally - this is not necessarily an error
                // The modal can still show dataset information without local session data
                setState(prev => ({
                    ...prev,
                    sessionData: null,
                    loading: false,
                    error: null,
                    sessionRetryAvailable: true
                }));
            }
        } catch (error) {
            console.error('Failed to load dataset details:', error);

            let errorMessage = 'Failed to load session data';
            let retryAvailable = true;

            if (error instanceof Error) {
                errorMessage = error.message;

                // Determine if retry should be available based on error type
                if (error.message.includes('corrupted') ||
                    error.message.includes('invalid structure') ||
                    error.message.includes('severely corrupted')) {
                    retryAvailable = false;
                } else if (error.message.includes('storage permissions')) {
                    errorMessage += ' Try restarting the app or checking your device settings.';
                } else if (error.message.includes('no motion data')) {
                    retryAvailable = false;
                }
            }

            // Limit retry attempts to prevent infinite loops
            if (state.sessionLoadAttempts >= 3) {
                retryAvailable = false;
                errorMessage += ' Maximum retry attempts reached. Please contact support if this issue persists.';
            }

            setState(prev => ({
                ...prev,
                sessionData: null,
                loading: false,
                error: errorMessage,
                sessionRetryAvailable: retryAvailable
            }));
        }
    }, [dataset, state.sessionLoadAttempts]);

    const loadCSVData = useCallback(async () => {
        if (!dataset) return;

        // Check if wallet is available
        if (!walletAddress) {
            setState(prev => ({
                ...prev,
                csvLoading: false,
                csvError: 'Please log in with your wallet to access dataset content. CSV data requires authentication for license verification.',
                csvLoadAttempts: prev.csvLoadAttempts + 1,
                csvRetryAvailable: false
            }));
            return;
        }

        setState(prev => ({
            ...prev,
            csvLoading: true,
            csvError: null,
            csvLoadAttempts: prev.csvLoadAttempts + 1
        }));

        try {
            // Generate CSV file name based on dataset info
            const fileName = `kinetic_${dataset.hand}_${dataset.finger}_${dataset.session_id.slice(0, 8)}.csv`;

            let csvText: string;
            let dataSource: string = 'unknown';

            // Try multiple data sources for CSV data with enhanced error handling
            try {
                // First, try the download API endpoint
                // Build URL with required query parameters for license verification
                const timestamp = Date.now();
                const downloadUrl = `${getApiUrl(`/api/dataset/${dataset.session_id}/download`)}?address=${walletAddress}&timestamp=${timestamp}`;

                const response = await fetch(downloadUrl, {
                    method: 'GET',
                    headers: {
                        'Accept': 'text/csv',
                    },
                    // Add timeout to prevent hanging requests
                    ...(createTimeoutSignal(30000) && { signal: createTimeoutSignal(30000) }) // 30 second timeout
                });

                if (response.ok) {
                    csvText = await response.text();
                    dataSource = 'download API';
                    console.log('📊 Loaded CSV from download API, length:', csvText.length);
                } else if (response.status === 404) {
                    throw new Error('Dataset file not found on server. The file may have been moved or deleted.');
                } else if (response.status === 403) {
                    throw new Error('Access denied. You may not have permission to download this dataset.');
                } else if (response.status >= 500) {
                    throw new Error('Server error occurred. Please try again later.');
                } else {
                    throw new Error(`Download failed with status ${response.status}: ${response.statusText}`);
                }
            } catch (downloadError) {
                console.log('📊 Download API failed, trying access API:', downloadError);

                // Fallback to access API
                try {
                    const accessUrl = `${getApiUrl(`/api/access/${dataset.session_id}`)}?wallet=${walletAddress}`;

                    const accessResponse = await fetch(accessUrl, {
                        method: 'GET',
                        headers: {
                            'Accept': 'text/csv',
                        },
                        ...(createTimeoutSignal(30000) && { signal: createTimeoutSignal(30000) }) // 30 second timeout
                    });

                    if (accessResponse.ok) {
                        csvText = await accessResponse.text();
                        dataSource = 'access API';
                        console.log('📊 Loaded CSV from access API, length:', csvText.length);
                    } else if (accessResponse.status === 404) {
                        throw new Error('Dataset not found. The dataset may have been removed or you may not have access.');
                    } else if (accessResponse.status === 403) {
                        throw new Error('Access denied. Please check your permissions for this dataset.');
                    } else if (accessResponse.status >= 500) {
                        throw new Error('Server error occurred. Please try again later.');
                    } else {
                        throw new Error(`Access failed with status ${accessResponse.status}: ${accessResponse.statusText}`);
                    }
                } catch (accessError) {
                    console.log('📊 Access API also failed:', accessError);

                    // Check if it's a network error
                    if (accessError instanceof TypeError && accessError.message.includes('fetch')) {
                        throw new Error('Network connection failed. Please check your internet connection and try again.');
                    }

                    // Check for timeout errors
                    if ((accessError as any)?.name === 'AbortError' ||
                        (accessError as Error)?.message?.includes('timeout')) {
                        throw new Error('Request timed out. The server may be experiencing high load. Please try again.');
                    }

                    // If both APIs failed, provide a comprehensive error message
                    throw new Error('Unable to load CSV data from any source. The dataset may be unavailable or you may not have access permissions.');
                }
            }

            // Validate CSV content before parsing
            if (!csvText || typeof csvText !== 'string') {
                throw new Error('Received invalid CSV data from server. The response was empty or not text.');
            }

            if (csvText.trim().length === 0) {
                throw new Error('CSV file is empty. The dataset may not contain any data.');
            }

            // Check for minimum expected content
            if (csvText.length < 50) {
                throw new Error('CSV file is too small to contain valid motion data. The file may be corrupted.');
            }

            // Check for basic CSV structure (should have commas and newlines)
            if (!csvText.includes(',') && !csvText.includes('\t')) {
                throw new Error('File does not appear to be in CSV format. Expected comma or tab-separated values.');
            }

            // Parse CSV using Papa Parse with enhanced error handling
            Papa.parse(csvText, {
                complete: (results) => {
                    try {
                        console.log('📊 Parsed CSV results:', {
                            rows: results.data.length,
                            errors: results.errors.length,
                            meta: results.meta
                        });

                        // Check for critical parsing errors
                        if (results.errors && results.errors.length > 0) {
                            const criticalErrors = results.errors.filter(error =>
                                error.type === 'Delimiter' ||
                                error.type === 'Quotes' ||
                                error.message.includes('Unable to auto-detect')
                            );

                            if (criticalErrors.length > 0) {
                                console.error('📊 Critical CSV parsing errors:', criticalErrors);
                                throw new Error(`CSV parsing failed: ${criticalErrors[0].message}. The file may be corrupted or in an unsupported format.`);
                            }

                            console.warn('📊 CSV parsing warnings:', results.errors);
                        }

                        if (!results.data || results.data.length === 0) {
                            throw new Error('No data found in CSV file. The file may be empty or corrupted.');
                        }

                        if (results.data.length < 2) {
                            throw new Error('CSV file must contain at least a header row and one data row.');
                        }

                        // Validate CSV structure
                        const headers = results.data[0] as string[];
                        if (!headers || headers.length === 0) {
                            throw new Error('CSV file has no headers. Motion data files must include column headers.');
                        }

                        // Check for expected motion data headers
                        const expectedHeaders = ['timestamp', 'accel_x', 'accel_y', 'accel_z', 'gyro_x', 'gyro_y', 'gyro_z'];
                        const hasMotionHeaders = expectedHeaders.some(expected =>
                            headers.some(header => header.toLowerCase().includes(expected.toLowerCase()))
                        );

                        if (!hasMotionHeaders) {
                            console.warn('📊 CSV does not appear to contain standard motion data headers');
                        }

                        // Filter out empty rows and validate data
                        const allRows = results.data.slice(1) as string[][];
                        const validRows = allRows.filter(row =>
                            row &&
                            row.length > 0 &&
                            row.some(cell => cell && cell.toString().trim().length > 0)
                        );

                        if (validRows.length === 0) {
                            throw new Error('CSV file contains no valid data rows. All rows appear to be empty.');
                        }

                        // Check data consistency
                        const headerCount = headers.length;
                        const inconsistentRows = validRows.filter(row => row.length !== headerCount);

                        if (inconsistentRows.length > validRows.length * 0.1) {
                            console.warn(`📊 Found ${inconsistentRows.length} rows with inconsistent column counts`);
                        }

                        // Calculate additional statistics
                        const fileSize = csvText.length;
                        const avgRowLength = validRows.reduce((sum, row) => sum + row.length, 0) / validRows.length;

                        // Validate file size is reasonable
                        if (fileSize > 50 * 1024 * 1024) { // 50MB
                            console.warn('📊 Large CSV file detected, performance may be affected');
                        }

                        console.log('📊 CSV parsing successful:', {
                            headers: headers.length,
                            validRows: validRows.length,
                            fileSize,
                            avgRowLength: avgRowLength.toFixed(1),
                            dataSource
                        });

                        setState(prev => ({
                            ...prev,
                            csvData: {
                                headers,
                                rows: validRows,
                                fileName,
                                fileSize,
                                avgRowLength,
                                totalRows: allRows.length,
                                validRows: validRows.length
                            },
                            csvLoading: false,
                            csvError: null,
                            csvRetryAvailable: true
                        }));
                    } catch (processingError) {
                        console.error('📊 CSV processing error:', processingError);
                        setState(prev => ({
                            ...prev,
                            csvData: null,
                            csvLoading: false,
                            csvError: processingError instanceof Error ? processingError.message : 'Failed to process CSV data'
                        }));
                    }
                },
                error: (parseError: any) => {
                    console.error('📊 CSV parse error:', parseError);
                    let errorMessage = 'Failed to parse CSV file';

                    if (parseError && parseError.message) {
                        errorMessage = `CSV parsing error: ${parseError.message}`;
                    }

                    // Provide specific guidance for common parsing issues
                    if (parseError.message && parseError.message.includes('delimiter')) {
                        errorMessage += ' The file may use an unsupported delimiter or format.';
                    }

                    setState(prev => ({
                        ...prev,
                        csvData: null,
                        csvLoading: false,
                        csvError: errorMessage
                    }));
                },
                header: false,
                skipEmptyLines: true,
                dynamicTyping: false, // Keep all data as strings for display
                transform: (value) => {
                    // Clean up cell values and handle potential issues
                    try {
                        if (typeof value === 'string') {
                            return value.trim();
                        } else if (value != null) {
                            return String(value);
                        } else {
                            return '';
                        }
                    } catch (transformError) {
                        console.warn('📊 Transform error for value:', value);
                        return '';
                    }
                }
            });
        } catch (error) {
            console.error('📊 Failed to load CSV:', error);

            let errorMessage = 'Failed to load CSV file';
            let retryAvailable = true;

            if (error instanceof Error) {
                errorMessage = error.message;

                // Determine if retry should be available based on error type
                if (error.message.includes('corrupted') ||
                    error.message.includes('invalid format') ||
                    error.message.includes('not in CSV format')) {
                    retryAvailable = false;
                } else if (error.message.includes('Access denied') ||
                    error.message.includes('not have permission')) {
                    retryAvailable = false;
                } else if (error.message.includes('not found') ||
                    error.message.includes('removed')) {
                    retryAvailable = false;
                }
            }

            // Limit retry attempts
            if (state.csvLoadAttempts >= 3) {
                retryAvailable = false;
                errorMessage += ' Maximum retry attempts reached.';
            }

            setState(prev => ({
                ...prev,
                csvData: null,
                csvLoading: false,
                csvError: errorMessage,
                csvRetryAvailable: retryAvailable
            }));
        }
    }, [dataset, state.csvLoadAttempts, walletAddress]);

    const handleShareCSV = useCallback(async () => {
        if (!state.csvData || !dataset) {
            Alert.alert('Error', 'No CSV data available to share');
            return;
        }

        try {
            // Reconstruct CSV content from parsed data
            const csvLines = [
                state.csvData.headers.join(','),
                ...state.csvData.rows.map(row => row.join(','))
            ];
            const csvContent = csvLines.join('\n');

            const fileName = state.csvData.fileName;

            if (Platform.OS === 'web') {
                // Web sharing using blob
                const blob = new Blob([csvContent], { type: 'text/csv' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = fileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(url);
            } else {
                // Mobile sharing
                const fileUri = (FileSystem as any).documentDirectory + fileName;

                await FileSystem.writeAsStringAsync(fileUri, csvContent);

                const isAvailable = await Sharing.isAvailableAsync();

                if (isAvailable) {
                    await Sharing.shareAsync(fileUri, {
                        mimeType: 'text/csv',
                        dialogTitle: 'Share Dataset CSV File',
                        UTI: 'public.comma-separated-values-text',
                    });
                } else {
                    Alert.alert(
                        'File Ready',
                        `CSV file saved to: ${fileUri}`,
                        [{ text: 'OK' }]
                    );
                }
            }
        } catch (error) {
            console.error('📊 Share failed:', error);
            Alert.alert(
                'Share Failed',
                error instanceof Error ? error.message : 'Failed to share CSV file',
                [{ text: 'OK' }]
            );
        }
    }, [state.csvData, dataset]);

    const handleDownload = useCallback(async () => {
        if (!dataset) {
            Alert.alert('Error', 'No dataset selected for download');
            return;
        }

        // Check if wallet is available
        if (!walletAddress) {
            Alert.alert(
                'Login Required',
                'Please log in with your wallet to download datasets. Authentication is required for license verification.',
                [{ text: 'OK' }]
            );
            return;
        }

        try {
            // Show loading state
            setState(prev => ({ ...prev, csvLoading: true, csvError: null }));

            // Generate file name
            const fileName = `kinetic_${dataset.hand}_${dataset.finger}_${dataset.session_id.slice(0, 8)}.csv`;

            // Get CSV data from API with enhanced error handling
            const timestamp = Date.now();
            const downloadUrl = `${getApiUrl(`/api/dataset/${dataset.session_id}/download`)}?address=${walletAddress}&timestamp=${timestamp}`;

            const response = await fetch(downloadUrl, {
                method: 'GET',
                headers: {
                    'Accept': 'text/csv',
                },
                ...(createTimeoutSignal(60000) && { signal: createTimeoutSignal(60000) }) // 60 second timeout for downloads
            });

            if (!response.ok) {
                let errorMessage = 'Download failed';

                if (response.status === 404) {
                    errorMessage = 'Dataset file not found on server';
                } else if (response.status === 403) {
                    errorMessage = 'Access denied. You may not have permission to download this dataset';
                } else if (response.status >= 500) {
                    errorMessage = 'Server error occurred. Please try again later';
                } else {
                    errorMessage = `Download failed: ${response.status} ${response.statusText}`;
                }

                throw new Error(errorMessage);
            }

            const csvContent = await response.text();

            // Validate downloaded content
            if (!csvContent || csvContent.trim().length === 0) {
                throw new Error('Downloaded file is empty');
            }

            if (csvContent.length < 50) {
                throw new Error('Downloaded file is too small to contain valid data');
            }

            if (Platform.OS === 'web') {
                // Web download using blob and URL
                const blob = new Blob([csvContent], { type: 'text/csv' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = fileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(url);

                Alert.alert('Success', 'Dataset downloaded successfully!');
            } else {
                // Mobile download using FileSystem and Sharing
                const fileUri = (FileSystem as any).documentDirectory + fileName;

                // Write file to device storage
                await FileSystem.writeAsStringAsync(fileUri, csvContent);

                console.log('📊 File saved to:', fileUri);

                // Check if sharing is available
                const isAvailable = await Sharing.isAvailableAsync();

                if (isAvailable) {
                    // Share the file
                    await Sharing.shareAsync(fileUri, {
                        mimeType: 'text/csv',
                        dialogTitle: 'Save Dataset CSV File',
                        UTI: 'public.comma-separated-values-text',
                    });
                } else {
                    // Fallback: show file location
                    Alert.alert(
                        'File Saved',
                        `Dataset saved to: ${fileUri}\n\nYou can find it in your device's Documents folder.`,
                        [{ text: 'OK' }]
                    );
                }
            }

            // Update CSV data if not already loaded (for preview purposes)
            if (!state.csvData) {
                try {
                    Papa.parse(csvContent, {
                        complete: (results) => {
                            if (results.data && results.data.length > 0) {
                                const headers = results.data[0] as string[];
                                const allRows = results.data.slice(1) as string[][];
                                const validRows = allRows.filter(row =>
                                    row && row.length > 0 && row.some(cell => cell && cell.trim().length > 0)
                                );

                                setState(prev => ({
                                    ...prev,
                                    csvData: {
                                        headers,
                                        rows: validRows,
                                        fileName,
                                        fileSize: csvContent.length,
                                        totalRows: allRows.length,
                                        validRows: validRows.length
                                    }
                                }));
                            }
                        },
                        header: false,
                        skipEmptyLines: true,
                    });
                } catch (parseError) {
                    console.warn('📊 Could not parse downloaded CSV for preview:', parseError);
                    // Don't fail the download if parsing fails
                }
            }

        } catch (error) {
            console.error('📊 Download failed:', error);

            let errorMessage = 'Failed to download dataset';
            let showRetry = true;

            if (error instanceof Error) {
                errorMessage = error.message;

                // Don't show retry for certain error types
                if (error.message.includes('Access denied') ||
                    error.message.includes('not found') ||
                    error.message.includes('permission')) {
                    showRetry = false;
                }
            }

            Alert.alert(
                'Download Failed',
                errorMessage,
                showRetry ? [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Retry', onPress: handleDownload }
                ] : [{ text: 'OK' }]
            );
        } finally {
            setState(prev => ({ ...prev, csvLoading: false }));
        }
    }, [dataset, walletAddress]);

    const handleTabChange = useCallback((tab: DatasetDetailsState['activeTab']) => {
        // Debounce tab changes to prevent rapid switching performance issues
        if (state.activeTab === tab) return;

        // Use requestAnimationFrame for smoother animations
        requestAnimationFrame(() => {
            // Animate tab transition with optimized timing
            Animated.timing(state.tabAnimation, {
                toValue: 1,
                duration: 150, // Reduced duration for snappier feel
                useNativeDriver: true,
            }).start(() => {
                setState(prev => ({ ...prev, activeTab: tab }));
                Animated.timing(state.tabAnimation, {
                    toValue: 0,
                    duration: 150,
                    useNativeDriver: true,
                }).start();
            });
        });
    }, [state.activeTab, state.tabAnimation]);

    const renderTabButton = useCallback((tab: DatasetDetailsState['activeTab'], label: string, icon: string) => {
        const isActive = state.activeTab === tab;
        return (
            <TouchableOpacity
                style={[styles.tabButton, isActive && styles.tabButtonActive]}
                onPress={() => handleTabChange(tab)}
                activeOpacity={0.7}
            >
                <SectionIcon
                    name={icon as any}
                    color={isActive ? DesignSystem.Colors.primary : DesignSystem.Colors.gray[400]}
                    size={20}
                />
                <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                    {label}
                </Text>
                {isActive && <View style={styles.activeTabIndicator} />}
            </TouchableOpacity>
        );
    }, [state.activeTab, handleTabChange]);

    const renderTabContent = () => {
        if (state.loading) {
            return (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={DesignSystem.Colors.primary} />
                    <Text style={styles.loadingText}>Loading dataset details...</Text>
                </View>
            );
        }

        // Only show error for critical failures, not missing session data
        if (state.error && state.error !== 'Session data not found locally') {
            return (
                <View style={styles.errorContainer}>
                    <SectionIcon name="alert-circle-outline" color={DesignSystem.Colors.destructive} size={48} />
                    <Text style={styles.errorTitle}>Failed to Load Session Data</Text>
                    <Text style={styles.errorText}>{state.error}</Text>
                    <View style={styles.errorActions}>
                        {state.sessionRetryAvailable && (
                            <Button
                                title={`Retry (${3 - state.sessionLoadAttempts} attempts left)`}
                                onPress={loadDatasetDetails}
                                variant="primary"
                                size="sm"
                            />
                        )}
                        <Button
                            title="Continue Without Session Data"
                            onPress={() => setState(prev => ({ ...prev, error: null }))}
                            variant="secondary"
                            size="sm"
                        />
                    </View>
                    <Text style={styles.errorHelpText}>
                        {state.sessionRetryAvailable
                            ? "You can retry loading the session data or continue viewing basic dataset information."
                            : "Session data cannot be recovered. You can still view basic dataset information and download the CSV file."
                        }
                    </Text>
                </View>
            );
        }

        switch (state.activeTab) {
            case 'overview':
                return renderOverviewTab();
            case 'csv':
                return renderCSVTab();
            default:
                return renderOverviewTab();
        }
    };

    const formatTime = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const formatDate = (date: Date): string => {
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const getQualityText = (quality: number): string => {
        const qualityTexts = ['Poor', 'Fair', 'Good', 'Great', 'Excellent'];
        return qualityTexts[quality - 1] || 'Unknown';
    };

    const getQualityColor = (quality: number): string => {
        if (quality >= 4) return DesignSystem.Colors.success;
        if (quality >= 3) return DesignSystem.Colors.warning;
        return DesignSystem.Colors.destructive;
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
        // Use performance-optimized sampling rate
        const sampleRate = Math.max(1, Math.floor(data.length / WAVEFORM_SAMPLE_RATE_DIVISOR));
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

    const WaveformChart = React.memo(({ data, title, color }: { data: number[], title: string, color: string }) => {
        const chartWidth = Dimensions.get('window').width - 80;
        const chartHeight = 120;
        const padding = 20;

        // Memoize expensive calculations
        const chartData = useMemo(() => {
            if (data.length === 0) return null;

            const maxValue = Math.max(...data.map(Math.abs));
            const minValue = -maxValue;
            const range = maxValue - minValue;

            const pathData = data.map((value, index) => {
                const x = (index / (data.length - 1)) * (chartWidth - padding * 2) + padding;
                const y = chartHeight - ((value - minValue) / range) * (chartHeight - padding * 2) + padding;
                return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
            }).join(' ');

            return { pathData, maxValue, minValue };
        }, [data, chartWidth, chartHeight, padding]);

        if (data.length === 0 || !chartData) {
            return (
                <View style={[styles.chartContainer, { height: chartHeight + padding * 2 }]}>
                    <Text style={styles.chartTitle}>{title}</Text>
                    <View style={styles.noDataContainer}>
                        <Text style={styles.noDataText}>No data available</Text>
                    </View>
                </View>
            );
        }

        return (
            <View style={[styles.chartContainer, { height: chartHeight + padding * 2 }]}>
                <Text style={styles.chartTitle}>{title}</Text>
                <Svg width={chartWidth} height={chartHeight + padding * 2}>
                    {/* Grid lines */}
                    <Line
                        x1={padding}
                        y1={chartHeight / 2 + padding}
                        x2={chartWidth - padding}
                        y2={chartHeight / 2 + padding}
                        stroke={DesignSystem.Colors.gray[700]}
                        strokeWidth={1}
                        strokeDasharray="2,2"
                    />

                    {/* Waveform path */}
                    <Path
                        d={chartData.pathData}
                        stroke={color}
                        strokeWidth={2}
                        fill="none"
                    />

                    {/* Y-axis labels */}
                    <SvgText
                        x={padding - 5}
                        y={padding + 5}
                        fontSize="10"
                        fill={DesignSystem.Colors.gray[400]}
                        textAnchor="end"
                    >
                        {chartData.maxValue.toFixed(1)}
                    </SvgText>
                    <SvgText
                        x={padding - 5}
                        y={chartHeight / 2 + padding + 3}
                        fontSize="10"
                        fill={DesignSystem.Colors.gray[400]}
                        textAnchor="end"
                    >
                        0
                    </SvgText>
                    <SvgText
                        x={padding - 5}
                        y={chartHeight + padding - 5}
                        fontSize="10"
                        fill={DesignSystem.Colors.gray[400]}
                        textAnchor="end"
                    >
                        {chartData.minValue.toFixed(1)}
                    </SvgText>
                </Svg>
            </View>
        );
    });

    // Optimized CSV Table component with virtualization for large datasets
    const CSVTable = React.memo(({ csvData }: { csvData: CSVData }) => {
        const displayRows = useMemo(() => {
            return csvData.rows.slice(0, MAX_CSV_ROWS_DISPLAY);
        }, [csvData.rows]);

        return (
            <View style={styles.tableContainer}>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={true}
                    style={styles.tableScrollContainer}
                >
                    <View style={styles.table}>
                        {/* Header Row */}
                        <View style={styles.headerRow}>
                            {csvData.headers.map((header, index) => (
                                <View key={index} style={styles.headerCell}>
                                    <Text style={styles.headerText} numberOfLines={1}>
                                        {header}
                                    </Text>
                                </View>
                            ))}
                        </View>

                        {/* Data Rows */}
                        {displayRows.map((row, rowIndex) => (
                            <View key={rowIndex} style={[
                                styles.dataRow,
                                rowIndex % 2 === 0 ? styles.evenRow : styles.oddRow
                            ]}>
                                {row.map((cell, cellIndex) => (
                                    <View key={cellIndex} style={styles.dataCell}>
                                        <Text style={styles.cellText} numberOfLines={1}>
                                            {cell}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        ))}
                    </View>
                </ScrollView>
            </View>
        );
    });

    const renderOverviewTab = () => {
        if (!dataset) return null;

        return (
            <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
                {/* Session Overview Card */}
                <View style={styles.overviewCard}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="analytics-outline" color={DesignSystem.Colors.accent} size={24} />
                        <Text style={styles.cardTitle}>Session Overview</Text>
                    </View>

                    <View style={styles.overviewGrid}>
                        <View style={styles.overviewItem}>
                            <Text style={styles.overviewLabel}>Hand & Finger</Text>
                            <Text style={styles.overviewValue}>
                                {dataset.hand} {dataset.finger}
                            </Text>
                        </View>
                        <View style={styles.overviewItem}>
                            <Text style={styles.overviewLabel}>Duration</Text>
                            <Text style={styles.overviewValue}>
                                {state.sessionData ? formatTime(state.sessionData.duration) : `${dataset.duration_sec.toFixed(1)}s`}
                            </Text>
                        </View>
                        {state.sessionData && (
                            <View style={styles.overviewItem}>
                                <Text style={styles.overviewLabel}>Quality</Text>
                                <View style={styles.qualityContainer}>
                                    <Text style={[styles.overviewValue, { color: getQualityColor(state.sessionData.quality) }]}>
                                        {getQualityText(state.sessionData.quality)}
                                    </Text>
                                    <View style={styles.starsContainer}>
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <SectionIcon
                                                key={star}
                                                name={star <= state.sessionData!.quality ? "star" : "star-outline"}
                                                color={star <= state.sessionData!.quality ? DesignSystem.Colors.warning : DesignSystem.Colors.gray[600]}
                                                size={14}
                                            />
                                        ))}
                                    </View>
                                </View>
                            </View>
                        )}
                        {state.sessionData && (
                            <View style={styles.overviewItem}>
                                <Text style={styles.overviewLabel}>Points Earned</Text>
                                <Text style={[styles.overviewValue, { color: DesignSystem.Colors.success }]}>
                                    +{state.sessionData.pointsEarned}
                                </Text>
                            </View>
                        )}
                    </View>

                    {state.sessionData && (
                        <View style={styles.dateContainer}>
                            <SectionIcon name="time-outline" color={DesignSystem.Colors.gray[400]} size={16} />
                            <Text style={styles.dateText}>{formatDate(state.sessionData.recordedAt)}</Text>
                        </View>
                    )}
                </View>

                {/* Dataset Metadata Card */}
                <View style={styles.overviewCard}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="information-circle-outline" color={DesignSystem.Colors.primary} size={24} />
                        <Text style={styles.cardTitle}>Dataset Information</Text>
                    </View>

                    <View style={styles.overviewGrid}>
                        <View style={styles.overviewItem}>
                            <Text style={styles.overviewLabel}>Sampling Rate</Text>
                            <Text style={styles.overviewValue}>{dataset.sampling_hz}Hz</Text>
                        </View>
                        <View style={styles.overviewItem}>
                            <Text style={styles.overviewLabel}>Price</Text>
                            <Text style={styles.overviewValue}>{dataset.price_eth} MNT</Text>
                        </View>
                        {state.sessionData && (
                            <View style={styles.overviewItem}>
                                <Text style={styles.overviewLabel}>Data Points</Text>
                                <Text style={styles.overviewValue}>{state.sessionData.data.length}</Text>
                            </View>
                        )}
                    </View>

                    <View style={styles.descriptionSection}>
                        <Text style={styles.descriptionLabel}>Description</Text>
                        <Text style={styles.descriptionText}>{dataset.description}</Text>
                    </View>

                    <View style={styles.metadataSection}>
                        <Text style={styles.metadataLabel}>Session ID</Text>
                        <Text style={styles.metadataValue}>{dataset.session_id}</Text>

                        <Text style={styles.metadataLabel}>Created</Text>
                        <Text style={styles.metadataValue}>
                            {new Date(dataset.created_at).toLocaleDateString()}
                        </Text>

                        {dataset.token_id && (
                            <>
                                <Text style={styles.metadataLabel}>Token ID</Text>
                                <Text style={styles.metadataValue}>{dataset.token_id}</Text>
                            </>
                        )}
                    </View>
                </View>

                {/* Session Notes (if available) */}
                {state.sessionData && state.sessionData.notes && (
                    <View style={styles.overviewCard}>
                        <View style={styles.cardHeader}>
                            <SectionIcon name="document-text-outline" color={DesignSystem.Colors.gray[400]} size={24} />
                            <Text style={styles.cardTitle}>Notes</Text>
                        </View>
                        <Text style={styles.notesText}>{state.sessionData.notes}</Text>
                    </View>
                )}

                {/* Session Tags (if available) */}
                {state.sessionData && state.sessionData.tags && state.sessionData.tags.length > 0 && (
                    <View style={styles.overviewCard}>
                        <View style={styles.cardHeader}>
                            <SectionIcon name="pricetag-outline" color={DesignSystem.Colors.accent} size={24} />
                            <Text style={styles.cardTitle}>Tags</Text>
                        </View>
                        <View style={styles.tagsContainer}>
                            {state.sessionData.tags.map((tag, index) => (
                                <View key={index} style={styles.tag}>
                                    <Text style={styles.tagText}>{tag}</Text>
                                </View>
                            ))}
                        </View>
                    </View>
                )}
            </ScrollView>
        );
    };

    const renderWaveformsTab = () => {
        if (!waveformData) {
            return (
                <View style={styles.tabContent}>
                    <View style={styles.placeholderContainer}>
                        <SectionIcon name="pulse-outline" color={DesignSystem.Colors.gray[400]} size={48} />
                        <Text style={styles.placeholderText}>
                            No Session Data
                        </Text>
                        <Text style={styles.placeholderSubtext}>
                            Session data is not available locally. Waveforms can only be displayed for locally stored sessions.
                        </Text>
                    </View>
                </View>
            );
        }

        return (
            <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
                {/* Motion Waveforms Card */}
                <View style={styles.overviewCard}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="pulse-outline" color={DesignSystem.Colors.accent} size={24} />
                        <Text style={styles.cardTitle}>Motion Waveforms</Text>
                    </View>

                    <Suspense fallback={
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="small" color={DesignSystem.Colors.primary} />
                            <Text style={styles.loadingText}>Loading waveforms...</Text>
                        </View>
                    }>
                        <LazyWaveformChart
                            data={waveformData.accelerometer}
                            title="Accelerometer (g)"
                            color={DesignSystem.Colors.accent}
                        />

                        <LazyWaveformChart
                            data={waveformData.gyroscope}
                            title="Gyroscope (°/s)"
                            color={DesignSystem.Colors.primary}
                        />
                    </Suspense>
                </View>
            </ScrollView>
        );
    };

    const renderCSVTab = () => {
        if (state.csvLoading) {
            return (
                <View style={styles.tabContent}>
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={DesignSystem.Colors.primary} />
                        <Text style={styles.loadingText}>Loading CSV data...</Text>
                    </View>
                </View>
            );
        }

        if (state.csvError) {
            return (
                <View style={styles.tabContent}>
                    <View style={styles.errorContainer}>
                        <SectionIcon name="alert-circle-outline" color={DesignSystem.Colors.destructive} size={48} />
                        <Text style={styles.errorTitle}>Failed to Load CSV Data</Text>
                        <Text style={styles.errorText}>{state.csvError}</Text>
                        <View style={styles.errorActions}>
                            {state.csvRetryAvailable && (
                                <Button
                                    title={`Retry (${3 - state.csvLoadAttempts} attempts left)`}
                                    onPress={loadCSVData}
                                    variant="primary"
                                    size="sm"
                                />
                            )}
                            <Button
                                title="Try Download Instead"
                                onPress={handleDownload}
                                variant="secondary"
                                size="sm"
                            />
                        </View>
                        <Text style={styles.errorHelpText}>
                            {state.csvRetryAvailable
                                ? "You can retry loading the CSV data or try downloading the file directly."
                                : "CSV data cannot be loaded. You can try downloading the raw file instead."
                            }
                        </Text>
                    </View>
                </View>
            );
        }

        if (!state.csvData) {
            return (
                <View style={styles.tabContent}>
                    <View style={styles.placeholderContainer}>
                        <SectionIcon name="document-text-outline" color={DesignSystem.Colors.gray[400]} size={48} />
                        <Text style={styles.placeholderText}>
                            CSV Data Viewer
                        </Text>
                        <Text style={styles.placeholderSubtext}>
                            Click the button below to load CSV data for this dataset
                        </Text>
                        <Button
                            title="Load CSV Data"
                            onPress={loadCSVData}
                            variant="primary"
                            size="sm"
                        />
                    </View>
                </View>
            );
        }

        return (
            <ScrollView
                style={styles.tabContent}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: DesignSystem.Spacing.xxl }}
            >
                {/* CSV Statistics Card */}
                <View style={styles.overviewCard}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="document-text-outline" color={DesignSystem.Colors.accent} size={24} />
                        <Text style={styles.cardTitle}>CSV File Information</Text>
                    </View>

                    <View style={styles.statsContainer}>
                        <View style={styles.statItem}>
                            <SectionIcon name="grid-outline" color={DesignSystem.Colors.accent} size={16} />
                            <Text style={styles.statLabel}>Columns</Text>
                            <Text style={styles.statValue}>{state.csvData.headers.length}</Text>
                        </View>
                        <View style={styles.statItem}>
                            <SectionIcon name="list-outline" color={DesignSystem.Colors.accent} size={16} />
                            <Text style={styles.statLabel}>Valid Rows</Text>
                            <Text style={styles.statValue}>
                                {state.csvData.validRows || state.csvData.rows.length}
                                {state.csvData.totalRows && state.csvData.totalRows !== state.csvData.validRows &&
                                    ` / ${state.csvData.totalRows}`
                                }
                            </Text>
                        </View>
                        <View style={styles.statItem}>
                            <SectionIcon name="document-text-outline" color={DesignSystem.Colors.accent} size={16} />
                            <Text style={styles.statLabel}>File Size</Text>
                            <Text style={styles.statValue}>
                                {state.csvData.fileSize ? `${(state.csvData.fileSize / 1024).toFixed(1)} KB` : 'N/A'}
                            </Text>
                        </View>
                        {state.csvData.avgRowLength && (
                            <View style={styles.statItem}>
                                <SectionIcon name="analytics-outline" color={DesignSystem.Colors.accent} size={16} />
                                <Text style={styles.statLabel}>Avg Cols/Row</Text>
                                <Text style={styles.statValue}>{state.csvData.avgRowLength.toFixed(1)}</Text>
                            </View>
                        )}
                    </View>

                    <View style={styles.csvActions}>
                        <Button
                            title="Download CSV"
                            onPress={handleDownload}
                            variant="primary"
                            size="sm"
                        />
                        <Button
                            title="Share CSV"
                            onPress={handleShareCSV}
                            variant="secondary"
                            size="sm"
                        />
                        <Button
                            title="Refresh"
                            onPress={loadCSVData}
                            variant="secondary"
                            size="sm"
                        />
                    </View>
                </View>

                {/* CSV Data Preview Card */}
                <View style={styles.overviewCard}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="grid-outline" color={DesignSystem.Colors.primary} size={24} />
                        <Text style={styles.cardTitle}>Data Preview</Text>
                    </View>

                    {state.csvData.rows.length > MAX_CSV_ROWS_DISPLAY && (
                        <Text style={styles.tableNote}>
                            Showing first {MAX_CSV_ROWS_DISPLAY} rows of {state.csvData.rows.length} total
                        </Text>
                    )}

                    <CSVTable csvData={state.csvData} />
                </View>
            </ScrollView>
        );
    };

    const renderStatsTab = () => {
        if (!dataStats) {
            return (
                <View style={styles.tabContent}>
                    <View style={styles.placeholderContainer}>
                        <SectionIcon name="bar-chart-outline" color={DesignSystem.Colors.gray[400]} size={48} />
                        <Text style={styles.placeholderText}>
                            No Session Data
                        </Text>
                        <Text style={styles.placeholderSubtext}>
                            Session data is not available locally. Statistics can only be displayed for locally stored sessions.
                        </Text>
                    </View>
                </View>
            );
        }

        return (
            <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
                {/* Data Statistics Card */}
                <View style={styles.overviewCard}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="bar-chart-outline" color={DesignSystem.Colors.primary} size={24} />
                        <Text style={styles.cardTitle}>Motion Data Statistics</Text>
                    </View>

                    <View style={styles.statsGrid}>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Data Points</Text>
                            <Text style={styles.statValue}>{state.sessionData.data.length}</Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Avg Acceleration</Text>
                            <Text style={styles.statValue}>{dataStats.avgAccel.toFixed(2)} g</Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Max Acceleration</Text>
                            <Text style={styles.statValue}>{dataStats.maxAccel.toFixed(2)} g</Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Avg Gyroscope</Text>
                            <Text style={styles.statValue}>{dataStats.avgGyro.toFixed(2)} °/s</Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Max Gyroscope</Text>
                            <Text style={styles.statValue}>{dataStats.maxGyro.toFixed(2)} °/s</Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Sample Rate</Text>
                            <Text style={styles.statValue}>{dataset?.sampling_hz}Hz</Text>
                        </View>
                    </View>
                </View>

                {/* Session Performance Card */}
                <View style={styles.overviewCard}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="trophy-outline" color={DesignSystem.Colors.success} size={24} />
                        <Text style={styles.cardTitle}>Session Performance</Text>
                    </View>

                    <View style={styles.statsGrid}>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Quality Rating</Text>
                            <Text style={[styles.statValue, { color: getQualityColor(state.sessionData.quality) }]}>
                                {getQualityText(state.sessionData.quality)}
                            </Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Points Earned</Text>
                            <Text style={[styles.statValue, { color: DesignSystem.Colors.success }]}>
                                +{state.sessionData.pointsEarned}
                            </Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Duration</Text>
                            <Text style={styles.statValue}>{formatTime(state.sessionData.duration)}</Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Recording Date</Text>
                            <Text style={styles.statValue}>
                                {state.sessionData.recordedAt.toLocaleDateString()}
                            </Text>
                        </View>
                    </View>
                </View>
            </ScrollView>
        );
    };

    if (!visible) return null;

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="pageSheet"
            onRequestClose={onClose}
        >
            <SafeAreaView style={styles.container}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                        <SectionIcon name="close" color={DesignSystem.Colors.foreground} size={24} />
                    </TouchableOpacity>

                    <View style={styles.titleContainer}>
                        <Text style={styles.title}>Dataset Details</Text>
                        {dataset && (
                            <Text style={styles.subtitle}>
                                {dataset.hand} {dataset.finger} motion data
                            </Text>
                        )}
                    </View>

                    <View style={styles.headerActions}>
                        <TouchableOpacity onPress={loadDatasetDetails} style={styles.refreshButton}>
                            <SectionIcon name="refresh-outline" color={DesignSystem.Colors.gray[400]} size={20} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={handleDownload} style={styles.downloadButton}>
                            <SectionIcon name="download-outline" color={DesignSystem.Colors.primary} size={24} />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Tab Navigation */}
                <View style={styles.tabNavigation}>
                    {renderTabButton('overview', 'Overview', 'information-circle-outline')}
                    {renderTabButton('csv', 'CSV Data', 'document-text-outline')}
                </View>

                {/* Tab Content */}
                <Animated.View
                    style={[
                        styles.contentContainer,
                        {
                            opacity: state.tabAnimation.interpolate({
                                inputRange: [0, 1],
                                outputRange: [1, 0.3],
                            }),
                        }
                    ]}
                >
                    {renderTabContent()}
                </Animated.View>
            </SafeAreaView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: DesignSystem.Colors.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: DesignSystem.Spacing.lg,
        paddingVertical: DesignSystem.Spacing.base,
        borderBottomWidth: 1,
        borderBottomColor: DesignSystem.Colors.border,
    },
    closeButton: {
        padding: DesignSystem.Spacing.sm,
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: DesignSystem.Spacing.sm,
    },
    refreshButton: {
        padding: DesignSystem.Spacing.sm,
    },
    downloadButton: {
        padding: DesignSystem.Spacing.sm,
    },
    titleContainer: {
        flex: 1,
        alignItems: 'center',
        paddingHorizontal: DesignSystem.Spacing.base,
    },
    title: {
        fontSize: DesignSystem.Typography.sizes.lg,
        fontWeight: DesignSystem.Typography.weights.bold,
        color: DesignSystem.Colors.foreground,
    },
    subtitle: {
        fontSize: DesignSystem.Typography.sizes.sm,
        color: DesignSystem.Colors.gray[400],
        marginTop: 2,
        textTransform: 'capitalize',
    },
    tabNavigation: {
        flexDirection: 'row',
        backgroundColor: DesignSystem.Colors.card,
        borderBottomWidth: 1,
        borderBottomColor: DesignSystem.Colors.border,
    },
    tabButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: DesignSystem.Spacing.base,
        paddingHorizontal: DesignSystem.Spacing.sm,
    },
    tabButtonActive: {
        borderBottomWidth: 2,
        borderBottomColor: DesignSystem.Colors.primary,
    },
    activeTabIndicator: {
        position: 'absolute',
        bottom: -1,
        left: 0,
        right: 0,
        height: 2,
        backgroundColor: DesignSystem.Colors.primary,
    },
    tabLabel: {
        fontSize: DesignSystem.Typography.sizes.sm,
        color: DesignSystem.Colors.gray[400],
        marginLeft: DesignSystem.Spacing.xs,
        fontWeight: DesignSystem.Typography.weights.medium,
    },
    tabLabelActive: {
        color: DesignSystem.Colors.primary,
        fontWeight: DesignSystem.Typography.weights.semibold,
    },
    contentContainer: {
        flex: 1,
    },
    tabContent: {
        flex: 1,
        padding: DesignSystem.Spacing.lg,
    },
    tabContentContainer: {
        paddingBottom: DesignSystem.Spacing.xl,
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: DesignSystem.Spacing['2xl'],
    },
    loadingText: {
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.gray[400],
        marginTop: DesignSystem.Spacing.base,
    },
    errorContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: DesignSystem.Spacing['2xl'],
    },
    errorTitle: {
        fontSize: DesignSystem.Typography.sizes.xl,
        fontWeight: DesignSystem.Typography.weights.bold,
        color: DesignSystem.Colors.foreground,
        marginTop: DesignSystem.Spacing.base,
        marginBottom: DesignSystem.Spacing.sm,
    },
    errorText: {
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.destructive,
        textAlign: 'center',
        marginBottom: DesignSystem.Spacing.lg,
    },
    errorActions: {
        flexDirection: 'row',
        gap: DesignSystem.Spacing.sm,
        marginBottom: DesignSystem.Spacing.base,
        flexWrap: 'wrap',
        justifyContent: 'center',
    },
    errorHelpText: {
        fontSize: DesignSystem.Typography.sizes.sm,
        color: DesignSystem.Colors.gray[400],
        textAlign: 'center',
        lineHeight: 20,
        paddingHorizontal: DesignSystem.Spacing.lg,
    },
    overviewCard: {
        backgroundColor: DesignSystem.Colors.card,
        borderRadius: DesignSystem.BorderRadius.lg,
        padding: DesignSystem.Spacing.lg,
        borderWidth: 1,
        borderColor: DesignSystem.Colors.border,
        marginBottom: DesignSystem.Spacing.lg,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: DesignSystem.Spacing.lg,
    },
    cardTitle: {
        fontSize: DesignSystem.Typography.sizes.lg,
        fontWeight: DesignSystem.Typography.weights.semibold,
        color: DesignSystem.Colors.foreground,
        marginLeft: DesignSystem.Spacing.sm,
    },
    overviewGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: DesignSystem.Spacing.base,
        marginBottom: DesignSystem.Spacing.lg,
    },
    overviewItem: {
        flex: 1,
        minWidth: '45%',
    },
    overviewLabel: {
        fontSize: DesignSystem.Typography.sizes.sm,
        color: DesignSystem.Colors.gray[400],
        marginBottom: 4,
    },
    overviewValue: {
        fontSize: DesignSystem.Typography.sizes.base,
        fontWeight: DesignSystem.Typography.weights.semibold,
        color: DesignSystem.Colors.foreground,
        textTransform: 'capitalize',
    },
    qualityContainer: {
        flexDirection: 'column',
        gap: 4,
    },
    starsContainer: {
        flexDirection: 'row',
        gap: 2,
    },
    dateContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: DesignSystem.Spacing.base,
        paddingTop: DesignSystem.Spacing.base,
        borderTopWidth: 1,
        borderTopColor: DesignSystem.Colors.border,
    },
    dateText: {
        fontSize: DesignSystem.Typography.sizes.sm,
        color: DesignSystem.Colors.gray[400],
        marginLeft: DesignSystem.Spacing.sm,
    },
    notesText: {
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.foreground,
        lineHeight: 22,
    },
    tagsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: DesignSystem.Spacing.sm,
    },
    tag: {
        backgroundColor: DesignSystem.Colors.primary,
        paddingHorizontal: DesignSystem.Spacing.base,
        paddingVertical: DesignSystem.Spacing.xs,
        borderRadius: DesignSystem.BorderRadius.full,
    },
    tagText: {
        fontSize: DesignSystem.Typography.sizes.xs,
        fontWeight: DesignSystem.Typography.weights.medium,
        color: DesignSystem.Colors.primaryForeground,
    },
    chartContainer: {
        marginBottom: DesignSystem.Spacing.base,
    },
    chartTitle: {
        fontSize: DesignSystem.Typography.sizes.sm,
        fontWeight: DesignSystem.Typography.weights.semibold,
        color: DesignSystem.Colors.foreground,
        marginBottom: DesignSystem.Spacing.sm,
    },
    noDataContainer: {
        height: 120,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: DesignSystem.Colors.gray[800],
        borderRadius: DesignSystem.BorderRadius.md,
    },
    noDataText: {
        fontSize: DesignSystem.Typography.sizes.sm,
        color: DesignSystem.Colors.gray[500],
        fontStyle: 'italic',
    },
    statsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: DesignSystem.Spacing.base,
    },
    statItem: {
        width: '48%',
        minWidth: 100,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: DesignSystem.Spacing.sm,
    },
    statLabel: {
        fontSize: DesignSystem.Typography.sizes.xs,
        color: DesignSystem.Colors.gray[400],
        marginBottom: 4,
        marginTop: 4,
        textAlign: 'center',
    },
    statValue: {
        fontSize: DesignSystem.Typography.sizes.lg,
        fontWeight: DesignSystem.Typography.weights.bold,
        color: DesignSystem.Colors.foreground,
        textAlign: 'center',
    },
    descriptionSection: {
        marginBottom: DesignSystem.Spacing.lg,
        paddingTop: DesignSystem.Spacing.base,
        borderTopWidth: 1,
        borderTopColor: DesignSystem.Colors.border,
    },
    descriptionLabel: {
        fontSize: DesignSystem.Typography.sizes.sm,
        color: DesignSystem.Colors.gray[400],
        marginBottom: DesignSystem.Spacing.sm,
    },
    descriptionText: {
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.foreground,
        lineHeight: 22,
    },
    metadataSection: {
        paddingTop: DesignSystem.Spacing.base,
        borderTopWidth: 1,
        borderTopColor: DesignSystem.Colors.border,
    },
    metadataLabel: {
        fontSize: DesignSystem.Typography.sizes.xs,
        color: DesignSystem.Colors.gray[500],
        marginBottom: 4,
        marginTop: DesignSystem.Spacing.sm,
    },
    metadataValue: {
        fontSize: DesignSystem.Typography.sizes.sm,
        color: DesignSystem.Colors.gray[300],
        fontFamily: 'monospace',
    },
    placeholderContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: DesignSystem.Spacing['2xl'],
    },
    placeholderText: {
        fontSize: DesignSystem.Typography.sizes.lg,
        fontWeight: DesignSystem.Typography.weights.semibold,
        color: DesignSystem.Colors.gray[400],
        textAlign: 'center',
        marginTop: DesignSystem.Spacing.base,
    },
    placeholderSubtext: {
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.gray[500],
        textAlign: 'center',
        marginTop: DesignSystem.Spacing.sm,
        lineHeight: 22,
        paddingHorizontal: DesignSystem.Spacing.lg,
    },
    // CSV Viewer Styles
    statsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        backgroundColor: DesignSystem.Colors.gray[800],
        borderRadius: DesignSystem.BorderRadius.lg,
        padding: DesignSystem.Spacing.lg,
        marginBottom: DesignSystem.Spacing.lg,
        gap: DesignSystem.Spacing.base,
    },
    csvActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: DesignSystem.Spacing.sm,
        marginTop: DesignSystem.Spacing.base,
        flexWrap: 'wrap',
    },
    tableContainer: {
        backgroundColor: DesignSystem.Colors.gray[900],
        borderRadius: DesignSystem.BorderRadius.base,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: DesignSystem.Colors.border,
        maxHeight: 500,
        marginBottom: DesignSystem.Spacing.xl,
    },
    tableScrollContainer: {
        maxHeight: 480,
    },
    tableNote: {
        fontSize: DesignSystem.Typography.sizes.sm,
        color: DesignSystem.Colors.gray[400],
        marginBottom: DesignSystem.Spacing.base,
        textAlign: 'center',
        fontStyle: 'italic',
    },
    table: {
        minWidth: '100%',
    },
    headerRow: {
        flexDirection: 'row',
        backgroundColor: DesignSystem.Colors.accent,
        borderBottomWidth: 2,
        borderBottomColor: DesignSystem.Colors.primary,
    },
    headerCell: {
        minWidth: 120,
        paddingVertical: DesignSystem.Spacing.base,
        paddingHorizontal: DesignSystem.Spacing.sm,
        borderRightWidth: 1,
        borderRightColor: 'rgba(255, 255, 255, 0.1)',
        justifyContent: 'center',
    },
    headerText: {
        fontSize: DesignSystem.Typography.sizes.sm,
        fontWeight: DesignSystem.Typography.weights.bold,
        color: DesignSystem.Colors.background,
        textAlign: 'center',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    dataRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: DesignSystem.Colors.border,
    },
    evenRow: {
        backgroundColor: DesignSystem.Colors.gray[800],
    },
    oddRow: {
        backgroundColor: DesignSystem.Colors.gray[850] || DesignSystem.Colors.gray[900],
    },
    dataCell: {
        minWidth: 120,
        paddingVertical: DesignSystem.Spacing.sm,
        paddingHorizontal: DesignSystem.Spacing.sm,
        borderRightWidth: 1,
        borderRightColor: DesignSystem.Colors.border,
        justifyContent: 'center',
    },
    cellText: {
        fontSize: DesignSystem.Typography.sizes.xs,
        color: DesignSystem.Colors.gray[200],
        textAlign: 'center',
        fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    },
});