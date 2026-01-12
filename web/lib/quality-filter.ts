/**
 * Quality filtering utilities for the Kinetic dataset
 * Implements quality standards from requirements 5.5, 7.1, 7.3, 7.5
 */

export interface QualityMetrics {
    duration_sec: number;
    packet_loss_percent: number;
    actual_sampling_rate: number;
    signal_quality_score: number;
    overall_quality_score: number;
}

export interface QualityThresholds {
    MIN_DURATION_SEC: number;
    MAX_PACKET_LOSS_PERCENT: number;
    MIN_SAMPLING_RATE_HZ: number;
    MIN_QUALITY_SCORE: number;
}

export interface QualityResult {
    passes: boolean;
    reasons: string[];
    metrics: QualityMetrics;
}

export interface IMUFrame {
    timestamp_ms: number;
    ax: number;
    ay: number;
    az: number;
    gx: number;
    gy: number;
    gz: number;
}

// Default quality thresholds based on requirements
export const DEFAULT_QUALITY_THRESHOLDS: QualityThresholds = {
    MIN_DURATION_SEC: 2.0,
    MAX_PACKET_LOSS_PERCENT: 3.0,
    MIN_SAMPLING_RATE_HZ: 50,
    MIN_QUALITY_SCORE: 0.7
};

/**
 * Parse CSV data into IMU frames
 */
export function parseCSVData(csvData: string): IMUFrame[] {
    const lines = csvData.trim().split('\n');
    const frames: IMUFrame[] = [];

    // Skip header line
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const values = line.split(',').map(v => parseFloat(v.trim()));
        if (values.length === 7 && values.every(v => !isNaN(v))) {
            const [timestamp_ms, ax, ay, az, gx, gy, gz] = values;
            frames.push({ timestamp_ms, ax, ay, az, gx, gy, gz });
        }
    }

    return frames;
}

/**
 * Calculate packet loss percentage
 */
export function calculatePacketLoss(
    frames: IMUFrame[],
    expectedSamplingRate: number,
    duration: number
): number {
    const expectedFrames = Math.floor(duration * expectedSamplingRate);
    const actualFrames = frames.length;

    if (expectedFrames <= 0) return 0;

    return Math.max(0, (expectedFrames - actualFrames) / expectedFrames * 100);
}

/**
 * Calculate actual sampling rate from frame timestamps
 */
export function calculateActualSamplingRate(frames: IMUFrame[]): number {
    if (frames.length < 2) return 0;

    const firstTimestamp = frames[0].timestamp_ms;
    const lastTimestamp = frames[frames.length - 1].timestamp_ms;
    const timeDiff = (lastTimestamp - firstTimestamp) / 1000; // Convert to seconds

    if (timeDiff <= 0) return 0;

    return (frames.length - 1) / timeDiff;
}

/**
 * Calculate signal quality score based on data validity and range
 */
export function calculateSignalQuality(frames: IMUFrame[]): number {
    if (frames.length === 0) return 0;

    let validFrames = 0;
    let totalVariance = 0;

    // Calculate means for variance calculation
    const means = frames.reduce(
        (acc, frame) => ({
            ax: acc.ax + frame.ax,
            ay: acc.ay + frame.ay,
            az: acc.az + frame.az,
            gx: acc.gx + frame.gx,
            gy: acc.gy + frame.gy,
            gz: acc.gz + frame.gz
        }),
        { ax: 0, ay: 0, az: 0, gx: 0, gy: 0, gz: 0 }
    );

    Object.keys(means).forEach(key => {
        (means as any)[key] /= frames.length;
    });

    for (const frame of frames) {
        // Check if values are within reasonable ranges
        const accelInRange = Math.abs(frame.ax) <= 20 &&
            Math.abs(frame.ay) <= 20 &&
            Math.abs(frame.az) <= 20;

        const gyroInRange = Math.abs(frame.gx) <= 35 && // ±2000°/s ≈ 35 rad/s
            Math.abs(frame.gy) <= 35 &&
            Math.abs(frame.gz) <= 35;

        if (accelInRange && gyroInRange) {
            validFrames++;

            // Calculate variance contribution
            const variance = Math.pow(frame.ax - means.ax, 2) +
                Math.pow(frame.ay - means.ay, 2) +
                Math.pow(frame.az - means.az, 2) +
                Math.pow(frame.gx - means.gx, 2) +
                Math.pow(frame.gy - means.gy, 2) +
                Math.pow(frame.gz - means.gz, 2);

            totalVariance += variance;
        }
    }

    const validRatio = validFrames / frames.length;

    // Penalize sessions with too little variance (likely stuck/broken sensor)
    const avgVariance = totalVariance / Math.max(1, validFrames);
    const varianceScore = Math.min(1.0, avgVariance / 10.0); // Normalize variance

    return validRatio * 0.8 + varianceScore * 0.2;
}

/**
 * Calculate overall quality score
 */
export function calculateQualityScore(metrics: Omit<QualityMetrics, 'overall_quality_score'>): number {
    // Normalize individual metrics to 0-1 scale
    const duration_score = Math.min(1.0, metrics.duration_sec / 10.0); // Normalize to 10 seconds
    const packet_loss_score = Math.max(0, 1.0 - metrics.packet_loss_percent / 10.0); // Normalize to 10%
    const sampling_rate_score = Math.min(1.0, metrics.actual_sampling_rate / 100.0); // Normalize to 100Hz
    const signal_quality_score = metrics.signal_quality_score;

    // Weighted combination based on design document
    return (
        0.2 * duration_score +
        0.3 * packet_loss_score +
        0.2 * sampling_rate_score +
        0.3 * signal_quality_score
    );
}

/**
 * Calculate comprehensive quality metrics for a session
 */
export function calculateQualityMetrics(
    csvData: string,
    expectedSamplingRate: number,
    duration: number
): QualityMetrics {
    const frames = parseCSVData(csvData);

    const packet_loss_percent = calculatePacketLoss(frames, expectedSamplingRate, duration);
    const actual_sampling_rate = calculateActualSamplingRate(frames);
    const signal_quality_score = calculateSignalQuality(frames);

    const partialMetrics = {
        duration_sec: duration,
        packet_loss_percent,
        actual_sampling_rate,
        signal_quality_score
    };

    const overall_quality_score = calculateQualityScore(partialMetrics);

    return {
        ...partialMetrics,
        overall_quality_score
    };
}

/**
 * Check if session meets quality standards
 */
export function assessQuality(
    metrics: QualityMetrics,
    thresholds: QualityThresholds = DEFAULT_QUALITY_THRESHOLDS
): QualityResult {
    const reasons: string[] = [];

    if (metrics.duration_sec < thresholds.MIN_DURATION_SEC) {
        reasons.push(`Duration too short: ${metrics.duration_sec.toFixed(1)}s < ${thresholds.MIN_DURATION_SEC}s`);
    }

    if (metrics.packet_loss_percent > thresholds.MAX_PACKET_LOSS_PERCENT) {
        reasons.push(`Packet loss too high: ${metrics.packet_loss_percent.toFixed(1)}% > ${thresholds.MAX_PACKET_LOSS_PERCENT}%`);
    }

    if (metrics.actual_sampling_rate < thresholds.MIN_SAMPLING_RATE_HZ) {
        reasons.push(`Sampling rate too low: ${metrics.actual_sampling_rate.toFixed(1)}Hz < ${thresholds.MIN_SAMPLING_RATE_HZ}Hz`);
    }

    if (metrics.overall_quality_score < thresholds.MIN_QUALITY_SCORE) {
        reasons.push(`Quality score too low: ${metrics.overall_quality_score.toFixed(2)} < ${thresholds.MIN_QUALITY_SCORE}`);
    }

    return {
        passes: reasons.length === 0,
        reasons,
        metrics
    };
}

/**
 * Filter sessions based on quality criteria
 */
export function filterSessionsByQuality<T extends { duration_sec: number }>(
    sessions: T[],
    thresholds: Partial<QualityThresholds> = {}
): T[] {
    const finalThresholds = { ...DEFAULT_QUALITY_THRESHOLDS, ...thresholds };

    return sessions.filter(session => {
        // Basic filtering that can be done without full CSV analysis
        return session.duration_sec >= finalThresholds.MIN_DURATION_SEC;
    });
}

/**
 * Generate quality report for a set of sessions
 */
export interface QualityReport {
    total_sessions: number;
    sessions_passed: number;
    sessions_failed: number;
    pass_rate: number;
    average_quality_score: number;
    failure_reasons: Record<string, number>;
    quality_distribution: Record<string, number>;
}

export function generateQualityReport(results: QualityResult[]): QualityReport {
    const total_sessions = results.length;
    const sessions_passed = results.filter(r => r.passes).length;
    const sessions_failed = total_sessions - sessions_passed;
    const pass_rate = total_sessions > 0 ? sessions_passed / total_sessions : 0;

    const average_quality_score = total_sessions > 0
        ? results.reduce((sum, r) => sum + r.metrics.overall_quality_score, 0) / total_sessions
        : 0;

    // Count failure reasons
    const failure_reasons: Record<string, number> = {};
    results.filter(r => !r.passes).forEach(result => {
        result.reasons.forEach(reason => {
            const key = reason.split(':')[0]; // Extract reason type
            failure_reasons[key] = (failure_reasons[key] || 0) + 1;
        });
    });

    // Quality score distribution
    const quality_distribution: Record<string, number> = {
        '0.0-0.2': 0,
        '0.2-0.4': 0,
        '0.4-0.6': 0,
        '0.6-0.8': 0,
        '0.8-1.0': 0
    };

    results.forEach(result => {
        const score = result.metrics.overall_quality_score;
        if (score < 0.2) quality_distribution['0.0-0.2']++;
        else if (score < 0.4) quality_distribution['0.2-0.4']++;
        else if (score < 0.6) quality_distribution['0.4-0.6']++;
        else if (score < 0.8) quality_distribution['0.6-0.8']++;
        else quality_distribution['0.8-1.0']++;
    });

    return {
        total_sessions,
        sessions_passed,
        sessions_failed,
        pass_rate,
        average_quality_score,
        failure_reasons,
        quality_distribution
    };
}