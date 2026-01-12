/**
 * Kinetic App Design System
 * Centralized theme configuration following the brand style guide
 */

import { Platform } from 'react-native';

// Brand Colors - Dark Theme Base
export const Colors = {
    // Background Colors
    background: '#0a0a0f',        // Main dark background
    foreground: '#ffffff',        // White text
    card: '#1a1a1f',              // Card backgrounds
    cardForeground: '#ffffff',    // Text on cards

    // Brand Colors
    primary: '#9333ea',           // Purple-600 (main brand)
    primaryForeground: '#ffffff', // White on purple

    // Accent Colors
    accent: '#06b6d4',            // Cyan-500 (data highlights)
    destructive: '#ef4444',       // Red-500 (errors/warnings)
    success: '#10b981',           // Green-500 (success states)
    warning: '#f59e0b',           // Amber-500 (warnings)

    // Gray Scale
    gray: {
        50: '#f9fafb',
        100: '#f3f4f6',
        200: '#e5e7eb',
        300: '#d1d5db',
        400: '#9ca3af',             // Secondary text
        500: '#6b7280',             // Tertiary text  
        600: '#4b5563',
        700: '#374151',             // Borders
        800: '#1f2937',             // Muted backgrounds
        900: '#111827',
    },

    // Purple Scale
    purple: {
        50: '#faf5ff',
        100: '#f3e8ff',
        200: '#e9d5ff',
        300: '#c084fc',             // Light purple
        400: '#a78bfa',
        500: '#a855f7',             // Medium purple
        600: '#9333ea',             // Main purple (primary)
        700: '#7c3aed',             // Dark purple
        800: '#6b21a8',
        900: '#581c87',
    },

    // Semantic Colors
    border: '#374151',
    input: '#1f2937',
    ring: '#9333ea',

    // Status Colors
    status: {
        connected: '#10b981',
        connecting: '#f59e0b',
        disconnected: '#ef4444',
        recording: '#ef4444',
        calibrating: '#06b6d4',
    }
};

// Typography System
export const Typography = {
    // Font Families
    fonts: Platform.select({
        ios: {
            sans: 'system-ui',
            mono: 'ui-monospace',
            rounded: 'ui-rounded',
        },
        android: {
            sans: 'Roboto',
            mono: 'monospace',
            rounded: 'Roboto',
        },
        default: {
            sans: 'system-ui',
            mono: 'monospace',
            rounded: 'system-ui',
        },
    }),

    // Font Sizes
    sizes: {
        xs: 12,     // Caption text
        sm: 14,     // Secondary text
        base: 16,   // Body text
        lg: 18,     // Card titles
        xl: 20,     // Section headers
        '2xl': 24,  // Page titles
        '3xl': 28,  // Main titles
        '4xl': 32,  // Hero text
    },

    // Font Weights
    weights: {
        normal: '400' as const,
        medium: '500' as const,
        semibold: '600' as const,
        bold: '700' as const,
    },

    // Line Heights
    lineHeights: {
        tight: 1.2,
        normal: 1.4,
        relaxed: 1.6,
    },

    // Letter Spacing
    letterSpacing: {
        tight: -0.5,
        normal: 0,
        wide: 0.5,
    },
};

// Spacing System (based on 4px grid)
export const Spacing = {
    xs: 4,
    sm: 8,
    md: 12,
    base: 16,
    lg: 20,
    xl: 24,
    '2xl': 32,
    '3xl': 48,
    '4xl': 64,
};

// Border Radius System
export const BorderRadius = {
    none: 0,
    sm: 4,
    base: 8,
    md: 12,
    lg: 16,
    xl: 20,
    full: 9999,
};

// Shadow System
export const Shadows = {
    sm: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    base: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    md: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
    },
    lg: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 16,
        elevation: 4,
    },
    primary: {
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
};

// Component Styles
export const ComponentStyles = {
    // Card Styles
    card: {
        backgroundColor: Colors.card,
        padding: Spacing.lg,
        borderRadius: BorderRadius.md,
        marginBottom: Spacing.base,
        borderWidth: 1,
        borderColor: Colors.border,
        ...Shadows.md,
    },

    // Button Styles
    button: {
        primary: {
            backgroundColor: Colors.primary,
            paddingVertical: Spacing.base,
            paddingHorizontal: Spacing.xl,
            borderRadius: BorderRadius.md,
            ...Shadows.primary,
        },
        secondary: {
            backgroundColor: 'transparent',
            paddingVertical: Spacing.base,
            paddingHorizontal: Spacing.xl,
            borderRadius: BorderRadius.md,
            borderWidth: 1,
            borderColor: Colors.border,
            shadowColor: 'transparent',
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0,
            shadowRadius: 0,
            elevation: 0,
        },
        ghost: {
            backgroundColor: 'transparent',
            paddingVertical: Spacing.base,
            paddingHorizontal: Spacing.xl,
            borderRadius: BorderRadius.md,
            shadowColor: 'transparent',
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0,
            shadowRadius: 0,
            elevation: 0,
        },
    },

    // Status Indicator Styles
    statusPill: {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        justifyContent: 'center' as const,
        paddingHorizontal: Spacing.base,
        paddingVertical: Spacing.sm,
        backgroundColor: Colors.card,
        borderRadius: BorderRadius.xl,
        borderWidth: 1,
        borderColor: Colors.border,
        alignSelf: 'center' as const,
    },

    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },

    // Input Styles
    input: {
        backgroundColor: Colors.input,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: BorderRadius.md,
        paddingHorizontal: Spacing.base,
        paddingVertical: Spacing.md,
        fontSize: Typography.sizes.base,
        color: Colors.foreground,
    },
};

// Layout Constants
export const Layout = {
    // Container Spacing
    containerPadding: Spacing.lg,
    safeAreaTop: 60,

    // Touch Targets
    minTouchTarget: 44,

    // Screen Breakpoints
    breakpoints: {
        sm: 640,
        md: 768,
        lg: 1024,
        xl: 1280,
    },
};

// Animation Constants
export const Animations = {
    // Durations (in milliseconds)
    duration: {
        fast: 150,
        normal: 300,
        slow: 500,
    },

    // Easing
    easing: {
        ease: 'ease',
        easeIn: 'ease-in',
        easeOut: 'ease-out',
        easeInOut: 'ease-in-out',
    },

    // Common Animation Values
    activeOpacity: 0.7,
    disabledOpacity: 0.6,
};

// Accessibility
export const Accessibility = {
    // Minimum contrast ratios
    contrast: {
        normal: 4.5,
        large: 3,
    },

    // Touch target sizes
    touchTarget: {
        minimum: 44,
        comfortable: 48,
    },
};

// Export complete design system
export const DesignSystem = {
    Colors,
    Typography,
    Spacing,
    BorderRadius,
    Shadows,
    ComponentStyles,
    Layout,
    Animations,
    Accessibility,
};

export default DesignSystem;