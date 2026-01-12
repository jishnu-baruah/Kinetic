/**
 * Kinetic App Color System
 * Based on STYLE.md design system
 */

export const Colors = {
    // Dark Theme Base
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

    // Grays
    gray: {
        400: '#9ca3af',           // Secondary text
        500: '#6b7280',           // Tertiary text  
        600: '#4b5563',           // Muted elements
        700: '#374151',           // Borders
        800: '#1f2937',           // Muted backgrounds
    },

    // Purple Scale
    purple: {
        300: '#c084fc',           // Light purple
        500: '#a855f7',           // Medium purple
        600: '#9333ea',           // Main purple (primary)
        700: '#7c3aed',           // Dark purple
    }
} as const;

/**
 * Common shadow styles for consistency
 */
export const Shadows = {
    card: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
    },
    button: {
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    subtle: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 1,
    },
} as const;

/**
 * Common spacing values
 */
export const Spacing = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
} as const;

/**
 * Border radius values
 */
export const BorderRadius = {
    sm: 6,
    md: 8,
    lg: 12,
    xl: 16,
    pill: 20,
} as const;