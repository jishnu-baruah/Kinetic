import React, { createContext, useContext, ReactNode } from 'react';
import { Theme, ThemeColors } from '../types';

// Define the dark theme colors based on STYLE.md
const darkThemeColors: ThemeColors = {
    primary: '#9333ea',      // Purple-600
    secondary: '#a855f7',    // Purple-500
    accent: '#c084fc',       // Purple-400
    background: '#0f0f14',   // Background
    surface: '#1a1a1f',      // Card background
    text: '#ffffff',         // White text
    textSecondary: '#9ca3af', // Gray-400
    border: '#374151',       // Gray-700
    success: '#10b981',      // Emerald-500
    warning: '#f59e0b',      // Amber-500
    error: '#ef4444',        // Red-500
};

// Define spacing scale
const spacing = {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
};

// Define typography styles
const typography = {
    h1: {
        fontSize: 32,
        fontWeight: 'bold' as const,
        lineHeight: 40,
    },
    h2: {
        fontSize: 24,
        fontWeight: 'bold' as const,
        lineHeight: 32,
    },
    h3: {
        fontSize: 20,
        fontWeight: '600' as const,
        lineHeight: 28,
    },
    body: {
        fontSize: 16,
        fontWeight: 'normal' as const,
        lineHeight: 24,
    },
    caption: {
        fontSize: 14,
        fontWeight: 'normal' as const,
        lineHeight: 20,
    },
};

// Create the theme object
const darkTheme: Theme = {
    colors: darkThemeColors,
    spacing,
    typography,
};

// Theme Context
interface ThemeContextType {
    theme: Theme;
    isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// Provider Component
interface ThemeProviderProps {
    children: ReactNode;
}

export function KineticThemeProvider({ children }: ThemeProviderProps) {
    const contextValue: ThemeContextType = {
        theme: darkTheme,
        isDark: true, // For now, we only support dark theme
    };

    return (
        <ThemeContext.Provider value={contextValue}>
            {children}
        </ThemeContext.Provider>
    );
}

// Hook to use the theme
export function useTheme() {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a KineticThemeProvider');
    }
    return context;
}

// Export the theme for direct use
export { darkTheme };
export type { ThemeContextType };