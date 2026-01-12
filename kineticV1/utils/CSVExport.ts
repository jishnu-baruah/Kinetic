import { IMUData } from '../types';

/**
 * Utility functions for exporting IMU data to CSV format
 * Follows the backend API specification for CSV structure
 */

export interface CSVExportOptions {
    includeHeader?: boolean;
    precision?: number;
}

/**
 * Convert IMU data array to CSV format
 * CSV format: timestamp_ms,ax,ay,az,gx,gy,gz
 */
export function exportIMUDataToCSV(
    data: IMUData[],
    options: CSVExportOptions = {}
): string {
    const { includeHeader = true, precision = 6 } = options;

    if (!data || data.length === 0) {
        return includeHeader ? 'timestamp_ms,ax,ay,az,gx,gy,gz\n' : '';
    }

    const lines: string[] = [];

    // Add header if requested
    if (includeHeader) {
        lines.push('timestamp_ms,ax,ay,az,gx,gy,gz');
    }

    // Convert each IMU frame to CSV row
    for (const frame of data) {
        const timestamp = typeof frame.timestamp === 'string'
            ? parseFloat(frame.timestamp)
            : frame.timestamp;

        const row = [
            timestamp.toString(),
            frame.accelerometer.x.toFixed(precision),
            frame.accelerometer.y.toFixed(precision),
            frame.accelerometer.z.toFixed(precision),
            frame.gyroscope.x.toFixed(precision),
            frame.gyroscope.y.toFixed(precision),
            frame.gyroscope.z.toFixed(precision)
        ].join(',');

        lines.push(row);
    }

    return lines.join('\n');
}

/**
 * Validate CSV data format
 */
export function validateCSVFormat(csvData: string): {
    isValid: boolean;
    errors: string[];
    frameCount: number;
} {
    const errors: string[] = [];
    const lines = csvData.trim().split('\n');

    if (lines.length < 2) {
        errors.push('CSV must contain at least header and one data row');
        return { isValid: false, errors, frameCount: 0 };
    }

    // Validate header
    const expectedHeader = 'timestamp_ms,ax,ay,az,gx,gy,gz';
    const actualHeader = lines[0].trim();
    if (actualHeader !== expectedHeader) {
        errors.push(`Invalid CSV header. Expected: ${expectedHeader}`);
    }

    let validFrameCount = 0;

    // Validate data rows
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue; // Skip empty lines

        const values = line.split(',');
        if (values.length !== 7) {
            errors.push(`Row ${i}: Expected 7 columns, got ${values.length}`);
            continue;
        }

        // Check if all values are valid numbers
        const numericValues = values.map(v => parseFloat(v.trim()));
        if (numericValues.some(v => isNaN(v))) {
            errors.push(`Row ${i}: All values must be numbers`);
            continue;
        }

        validFrameCount++;
    }

    if (validFrameCount === 0) {
        errors.push('No valid data frames found');
    }

    return {
        isValid: errors.length === 0,
        errors,
        frameCount: validFrameCount
    };
}

/**
 * Calculate basic statistics from IMU data for quality assessment
 */
export function calculateIMUStatistics(data: IMUData[]): {
    duration_ms: number;
    frameCount: number;
    samplingRate: number;
    accelerometerStats: {
        mean: { x: number; y: number; z: number };
        variance: { x: number; y: number; z: number };
    };
    gyroscopeStats: {
        mean: { x: number; y: number; z: number };
        variance: { x: number; y: number; z: number };
    };
} {
    if (!data || data.length === 0) {
        return {
            duration_ms: 0,
            frameCount: 0,
            samplingRate: 0,
            accelerometerStats: {
                mean: { x: 0, y: 0, z: 0 },
                variance: { x: 0, y: 0, z: 0 }
            },
            gyroscopeStats: {
                mean: { x: 0, y: 0, z: 0 },
                variance: { x: 0, y: 0, z: 0 }
            }
        };
    }

    const frameCount = data.length;

    // Calculate duration
    const firstTimestamp = typeof data[0].timestamp === 'string'
        ? parseFloat(data[0].timestamp.toString())
        : data[0].timestamp;
    const lastTimestamp = typeof data[frameCount - 1].timestamp === 'string'
        ? parseFloat(data[frameCount - 1].timestamp.toString())
        : data[frameCount - 1].timestamp;

    const duration_ms = Number(lastTimestamp) - Number(firstTimestamp);
    const samplingRate = duration_ms > 0 ? (frameCount - 1) / (duration_ms / 1000) : 0;

    // Calculate accelerometer statistics
    const accelX = data.map(d => d.accelerometer.x);
    const accelY = data.map(d => d.accelerometer.y);
    const accelZ = data.map(d => d.accelerometer.z);

    const accelMeanX = accelX.reduce((sum, val) => sum + val, 0) / frameCount;
    const accelMeanY = accelY.reduce((sum, val) => sum + val, 0) / frameCount;
    const accelMeanZ = accelZ.reduce((sum, val) => sum + val, 0) / frameCount;

    const accelVarX = accelX.reduce((sum, val) => sum + Math.pow(val - accelMeanX, 2), 0) / frameCount;
    const accelVarY = accelY.reduce((sum, val) => sum + Math.pow(val - accelMeanY, 2), 0) / frameCount;
    const accelVarZ = accelZ.reduce((sum, val) => sum + Math.pow(val - accelMeanZ, 2), 0) / frameCount;

    // Calculate gyroscope statistics
    const gyroX = data.map(d => d.gyroscope.x);
    const gyroY = data.map(d => d.gyroscope.y);
    const gyroZ = data.map(d => d.gyroscope.z);

    const gyroMeanX = gyroX.reduce((sum, val) => sum + val, 0) / frameCount;
    const gyroMeanY = gyroY.reduce((sum, val) => sum + val, 0) / frameCount;
    const gyroMeanZ = gyroZ.reduce((sum, val) => sum + val, 0) / frameCount;

    const gyroVarX = gyroX.reduce((sum, val) => sum + Math.pow(val - gyroMeanX, 2), 0) / frameCount;
    const gyroVarY = gyroY.reduce((sum, val) => sum + Math.pow(val - gyroMeanY, 2), 0) / frameCount;
    const gyroVarZ = gyroZ.reduce((sum, val) => sum + Math.pow(val - gyroMeanZ, 2), 0) / frameCount;

    return {
        duration_ms,
        frameCount,
        samplingRate,
        accelerometerStats: {
            mean: { x: accelMeanX, y: accelMeanY, z: accelMeanZ },
            variance: { x: accelVarX, y: accelVarY, z: accelVarZ }
        },
        gyroscopeStats: {
            mean: { x: gyroMeanX, y: gyroMeanY, z: gyroMeanZ },
            variance: { x: gyroVarX, y: gyroVarY, z: gyroVarZ }
        }
    };
}