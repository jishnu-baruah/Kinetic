import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

interface AccessibilityState {
    isScreenReaderEnabled: boolean;
    isReduceMotionEnabled: boolean;
    isReduceTransparencyEnabled: boolean;
    isBoldTextEnabled: boolean;
    isGrayscaleEnabled: boolean;
    isInvertColorsEnabled: boolean;
}

export function useAccessibility(): AccessibilityState {
    const [accessibilityState, setAccessibilityState] = useState<AccessibilityState>({
        isScreenReaderEnabled: false,
        isReduceMotionEnabled: false,
        isReduceTransparencyEnabled: false,
        isBoldTextEnabled: false,
        isGrayscaleEnabled: false,
        isInvertColorsEnabled: false,
    });

    useEffect(() => {
        // Check initial accessibility settings
        const checkAccessibilitySettings = async () => {
            try {
                const [
                    screenReader,
                    reduceMotion,
                    reduceTransparency,
                    boldText,
                    grayscale,
                    invertColors,
                ] = await Promise.all([
                    AccessibilityInfo.isScreenReaderEnabled(),
                    AccessibilityInfo.isReduceMotionEnabled(),
                    AccessibilityInfo.isReduceTransparencyEnabled(),
                    AccessibilityInfo.isBoldTextEnabled(),
                    AccessibilityInfo.isGrayscaleEnabled(),
                    AccessibilityInfo.isInvertColorsEnabled(),
                ]);

                setAccessibilityState({
                    isScreenReaderEnabled: screenReader,
                    isReduceMotionEnabled: reduceMotion,
                    isReduceTransparencyEnabled: reduceTransparency,
                    isBoldTextEnabled: boldText,
                    isGrayscaleEnabled: grayscale,
                    isInvertColorsEnabled: invertColors,
                });
            } catch (error) {
                console.warn('Error checking accessibility settings:', error);
            }
        };

        checkAccessibilitySettings();

        // Set up listeners for accessibility changes
        const screenReaderListener = AccessibilityInfo.addEventListener(
            'screenReaderChanged',
            (isScreenReaderEnabled) => {
                setAccessibilityState(prev => ({ ...prev, isScreenReaderEnabled }));
            }
        );

        const reduceMotionListener = AccessibilityInfo.addEventListener(
            'reduceMotionChanged',
            (isReduceMotionEnabled) => {
                setAccessibilityState(prev => ({ ...prev, isReduceMotionEnabled }));
            }
        );

        const boldTextListener = AccessibilityInfo.addEventListener(
            'boldTextChanged',
            (isBoldTextEnabled) => {
                setAccessibilityState(prev => ({ ...prev, isBoldTextEnabled }));
            }
        );

        // Cleanup listeners
        return () => {
            screenReaderListener?.remove();
            reduceMotionListener?.remove();
            boldTextListener?.remove();
        };
    }, []);

    return accessibilityState;
}

// Utility functions for accessibility
export const getAccessibleTouchTarget = (size: number) => {
    const minSize = 44; // iOS HIG minimum
    return Math.max(size, minSize);
};

export const getAccessibleFontSize = (baseSize: number, isBoldTextEnabled: boolean) => {
    return isBoldTextEnabled ? baseSize * 1.2 : baseSize;
};

export const shouldReduceMotion = (isReduceMotionEnabled: boolean) => {
    return isReduceMotionEnabled;
};

export const getAccessibleColors = (
    normalColor: string,
    highContrastColor: string,
    isHighContrastEnabled: boolean
) => {
    return isHighContrastEnabled ? highContrastColor : normalColor;
};