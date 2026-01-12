import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Svg, { Path, Line } from 'react-native-svg';
import { IMUData } from '../types';

interface WaveformVisualizationProps {
    imuData: IMUData | null;
    isRecording: boolean;
    width?: number;
    height?: number;
}

interface DataPoint {
    timestamp: number;
    magnitude: number;
}

export function WaveformVisualization({
    imuData,
    isRecording,
    width = 300,
    height = 120
}: WaveformVisualizationProps) {
    const [dataPoints, setDataPoints] = useState<DataPoint[]>([]);
    const lastUpdateRef = useRef<number>(0);
    const maxPointsRef = useRef<number>(Math.floor(width / 2)); // One point every 2 pixels

    // Throttled data collection - only update every 100ms to prevent infinite loops
    useEffect(() => {
        if (!isRecording || !imuData || imuData.isStale) {
            return;
        }

        const now = Date.now();

        // Throttle updates to prevent excessive re-renders
        if (now - lastUpdateRef.current < 100) {
            return;
        }

        lastUpdateRef.current = now;

        // Calculate magnitude from accelerometer data
        const magnitude = Math.sqrt(
            (imuData.accelerometer?.x || 0) ** 2 +
            (imuData.accelerometer?.y || 0) ** 2 +
            (imuData.accelerometer?.z || 0) ** 2
        );

        const newPoint: DataPoint = {
            timestamp: now,
            magnitude: Math.min(magnitude, 50) // Cap at 50 for visualization
        };

        setDataPoints(prevPoints => {
            const updatedPoints = [...prevPoints, newPoint];

            // Keep only the most recent points that fit in our display width
            if (updatedPoints.length > maxPointsRef.current) {
                return updatedPoints.slice(-maxPointsRef.current);
            }

            return updatedPoints;
        });
    }, [imuData?.timestamp, isRecording]); // Only depend on timestamp to avoid excessive updates

    // Clear data when recording stops
    useEffect(() => {
        if (!isRecording) {
            setDataPoints([]);
        }
    }, [isRecording]);

    // Generate SVG path from data points
    const generatePath = (): string => {
        if (dataPoints.length < 2) {
            return `M 0 ${height / 2} L ${width} ${height / 2}`;
        }

        // Use a fixed scale instead of dynamic scaling to prevent height jumps
        const maxScale = 20; // Fixed maximum scale for consistent visualization
        const xStep = width / Math.max(dataPoints.length - 1, 1);
        const centerY = height / 2;
        const maxAmplitude = height * 0.35; // Use 35% of height for amplitude

        let path = '';

        dataPoints.forEach((point, index) => {
            const x = index * xStep;
            // Normalize magnitude to a fixed scale and constrain within bounds
            const normalizedMagnitude = Math.min(point.magnitude / maxScale, 1);
            const amplitude = normalizedMagnitude * maxAmplitude;
            // Oscillate around center, constrain Y within bounds
            const y = Math.max(
                height * 0.1,
                Math.min(
                    height * 0.9,
                    centerY + (Math.sin(index * 0.5) * amplitude)
                )
            );

            if (index === 0) {
                path += `M ${x} ${y}`;
            } else {
                path += ` L ${x} ${y}`;
            }
        });

        return path;
    };

    return (
        <View style={[styles.container, { width, height }]}>
            <Svg width={width} height={height} style={styles.svg} viewBox={`0 0 ${width} ${height}`}>
                {/* Grid lines */}
                <Line
                    x1="0"
                    y1={height / 2}
                    x2={width}
                    y2={height / 2}
                    stroke="#374151"
                    strokeWidth="1"
                    strokeDasharray="5,5"
                />
                <Line
                    x1="0"
                    y1={height * 0.25}
                    x2={width}
                    y2={height * 0.25}
                    stroke="#374151"
                    strokeWidth="0.5"
                    strokeDasharray="2,2"
                />
                <Line
                    x1="0"
                    y1={height * 0.75}
                    x2={width}
                    y2={height * 0.75}
                    stroke="#374151"
                    strokeWidth="0.5"
                    strokeDasharray="2,2"
                />

                {/* Waveform path */}
                <Path
                    d={generatePath()}
                    stroke="#06b6d4"
                    strokeWidth="2"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </Svg>

            {/* Overlay for visual effects */}
            {isRecording && dataPoints.length > 0 && (
                <View style={styles.activeOverlay} />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#1a1a1f',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#374151',
        overflow: 'hidden',
        position: 'relative',
    },
    waveformWrapper: {
        width: '100%',
        height: '100%',
        overflow: 'hidden', // Ensure content doesn't exceed bounds
    },
    svg: {
        backgroundColor: 'transparent',
    },
    activeOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: '#06b6d4',
        opacity: 0.05,
    },
});