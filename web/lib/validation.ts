import { SessionMetadata, IMUFrame } from './supabase';

export interface ValidationResult {
    isValid: boolean;
    errors: string[];
}

export interface CSVValidationResult extends ValidationResult {
    frames?: IMUFrame[];
}

export interface QualityMetrics {
    duration_sec: number;
    packet_loss_percent: number;
    sampling_rate_actual: number;
    signal_quality: number;
}

export interface QualityValidationResult extends ValidationResult {
    qualityScore: number;
    metrics: QualityMetrics;
}

// Validate session metadata according to requirements
export function validateSessionMetadata(metadata: any): ValidationResult {
    const errors: string[] = [];

    // Required fields validation
    const requiredFields = [
        'user_wallet', 'device_id', 'app_version', 'start_time', 'end_time',
        'sampling_rate_hz', 'hand', 'finger', 'activity_type', 'user_consented'
    ];

    for (const field of requiredFields) {
        if (!metadata[field]) {
            errors.push(`Missing required field: ${field}`);
        }
    }

    // Wallet address validation (Ethereum format)
    if (metadata.user_wallet && !/^0x[a-fA-F0-9]{40}$/.test(metadata.user_wallet)) {
        errors.push('Invalid wallet address format. Must be a valid Ethereum address.');
    }

    // Hand validation
    if (metadata.hand && !['left', 'right'].includes(metadata.hand)) {
        errors.push('Invalid hand value. Must be "left" or "right"');
    }

    // Finger validation
    if (metadata.finger && !['thumb', 'index', 'middle', 'ring', 'pinky'].includes(metadata.finger)) {
        errors.push('Invalid finger value. Must be one of: thumb, index, middle, ring, pinky');
    }

    // Activity type validation
    if (metadata.activity_type && !['gesture', 'exercise', 'free-motion', 'other'].includes(metadata.activity_type)) {
        errors.push('Invalid activity_type. Must be one of: gesture, exercise, free-motion, other');
    }

    // Mount position validation (optional field)
    if (metadata.mount_position && !['proximal', 'middle', 'distal'].includes(metadata.mount_position)) {
        errors.push('Invalid mount_position. Must be one of: proximal, middle, distal');
    }

    // Sampling rate validation
    if (metadata.sampling_rate_hz && (typeof metadata.sampling_rate_hz !== 'number' || metadata.sampling_rate_hz < 1)) {
        errors.push('Invalid sampling_rate_hz. Must be a positive number');
    }

    // Consent validation
    if (metadata.user_consented !== true) {
        errors.push('User consent is required');
    }

    // Date validation
    if (metadata.start_time && metadata.end_time) {
        const startTime = new Date(metadata.start_time);
        const endTime = new Date(metadata.end_time);

        if (isNaN(startTime.getTime()) || isNaN(endTime.getTime())) {
            errors.push('Invalid date format for start_time or end_time');
        } else if (endTime <= startTime) {
            errors.push('end_time must be after start_time');
        }
    }

    return { isValid: errors.length === 0, errors };
}

// Validate CSV format and parse IMU frames
export function validateAndParseCSV(csvData: string): CSVValidationResult {
    const errors: string[] = [];
    const lines = csvData.trim().split('\n');

    if (lines.length < 2) {
        errors.push('CSV must contain at least header and one data row');
        return { isValid: false, errors };
    }

    // Validate header
    const expectedHeader = 'timestamp_ms,ax,ay,az,gx,gy,gz';
    const actualHeader = lines[0].trim();
    if (actualHeader !== expectedHeader) {
        errors.push(`Invalid CSV header. Expected: ${expectedHeader}, Got: ${actualHeader}`);
        return { isValid: false, errors };
    }

    const frames: IMUFrame[] = [];

    // Validate data rows
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue; // Skip empty lines

        const values = line.split(',');
        if (values.length !== 7) {
            errors.push(`Invalid data row ${i}: Expected 7 columns, got ${values.length}`);
            continue;
        }

        const numericValues = values.map(v => parseFloat(v.trim()));

        if (numericValues.some(v => isNaN(v))) {
            errors.push(`Invalid data row ${i}: All values must be numbers`);
            continue;
        }

        const [timestamp_ms, ax, ay, az, gx, gy, gz] = numericValues;

        // Basic range validation for IMU data
        if (timestamp_ms < 0) {
            errors.push(`Invalid data row ${i}: timestamp_ms must be non-negative`);
            continue;
        }

        // Accelerometer range check (typical range: ±16g = ±156.8 m/s²)
        if (Math.abs(ax) > 200 || Math.abs(ay) > 200 || Math.abs(az) > 200) {
            errors.push(`Invalid data row ${i}: Accelerometer values seem out of range`);
        }

        // Gyroscope range check (typical range: ±2000 deg/s = ±34.9 rad/s)
        if (Math.abs(gx) > 40 || Math.abs(gy) > 40 || Math.abs(gz) > 40) {
            errors.push(`Invalid data row ${i}: Gyroscope values seem out of range`);
        }

        frames.push({ timestamp_ms, ax, ay, az, gx, gy, gz });
    }

    if (frames.length === 0) {
        errors.push('No valid data frames found in CSV');
    }

    return { isValid: errors.length === 0, errors, frames };
}

// Validate data quality according to requirements
export function validateDataQuality(frames: IMUFrame[], expectedSamplingRate: number): QualityValidationResult {
    const errors: string[] = [];

    if (frames.length === 0) {
        return {
            isValid: false,
            errors: ['No data frames to validate'],
            qualityScore: 0,
            metrics: {
                duration_sec: 0,
                packet_loss_percent: 100,
                sampling_rate_actual: 0,
                signal_quality: 0
            }
        };
    }

    // Calculate duration
    const duration_sec = (frames[frames.length - 1].timestamp_ms - frames[0].timestamp_ms) / 1000;

    // Validate minimum duration (Requirement 7.1)
    if (duration_sec < 2.0) {
        errors.push(`Session duration ${duration_sec.toFixed(2)}s is below minimum 2.0s requirement`);
    }

    // Calculate actual sampling rate
    const expectedFrames = Math.floor(duration_sec * expectedSamplingRate);
    const actualFrames = frames.length;
    const sampling_rate_actual = actualFrames / duration_sec;

    // Validate minimum sampling rate (Requirement 7.3)
    if (sampling_rate_actual < 50) {
        errors.push(`Actual sampling rate ${sampling_rate_actual.toFixed(1)}Hz is below minimum 50Hz requirement`);
    }

    // Calculate packet loss percentage
    const packet_loss_percent = Math.max(0, (expectedFrames - actualFrames) / expectedFrames * 100);

    // Validate maximum packet loss (Requirement 1.5, 7.2)
    if (packet_loss_percent > 3.0) {
        errors.push(`Packet loss ${packet_loss_percent.toFixed(1)}% exceeds maximum 3.0% requirement`);
    }

    // Calculate signal quality (simple metric based on data variance)
    const signal_quality = calculateSignalQuality(frames);

    // Validate signal quality (detect excessive noise - Requirement 7.4)
    if (signal_quality < 0.1) {
        errors.push('Signal quality is too low, possible excessive noise detected');
    }

    // Calculate overall quality score (0-1)
    let qualityScore = 1.0;

    // Penalize for duration below minimum
    if (duration_sec < 2.0) {
        qualityScore *= Math.max(0.1, duration_sec / 2.0);
    }

    // Penalize for low sampling rate
    if (sampling_rate_actual < 50) {
        qualityScore *= Math.max(0.1, sampling_rate_actual / 50);
    }

    // Penalize for packet loss
    if (packet_loss_percent > 3.0) {
        qualityScore *= Math.max(0.1, 1 - (packet_loss_percent - 3.0) / 10);
    }

    // Penalize for low signal quality
    qualityScore *= signal_quality;

    const metrics: QualityMetrics = {
        duration_sec,
        packet_loss_percent,
        sampling_rate_actual,
        signal_quality
    };

    return {
        isValid: errors.length === 0,
        errors,
        qualityScore,
        metrics
    };
}

// Calculate signal quality based on data characteristics
function calculateSignalQuality(frames: IMUFrame[]): number {
    if (frames.length < 10) return 0.1;

    // Calculate variance for each axis
    const axes = ['ax', 'ay', 'az', 'gx', 'gy', 'gz'] as const;
    let totalVariance = 0;

    for (const axis of axes) {
        const values = frames.map(f => f[axis]);
        const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
        const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
        totalVariance += variance;
    }

    // Normalize variance to 0-1 range (heuristic based on typical IMU data)
    const normalizedVariance = Math.min(1, totalVariance / 100);

    // Check for data continuity (no large gaps in timestamps)
    let continuityScore = 1.0;
    for (let i = 1; i < frames.length; i++) {
        const timeDiff = frames[i].timestamp_ms - frames[i - 1].timestamp_ms;
        if (timeDiff > 50) { // More than 50ms gap indicates potential issues
            continuityScore *= 0.9;
        }
    }

    return Math.min(1, normalizedVariance * continuityScore);
}

// Generate session hash from CSV data
export function generateSessionHash(csvData: string): string {
    const crypto = require('crypto');
    return crypto.createHash('sha256').update(csvData).digest('hex');
}

// Generate unique session ID
export function generateSessionId(): string {
    const crypto = require('crypto');
    return crypto.randomUUID();
}