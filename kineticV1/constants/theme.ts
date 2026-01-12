/**
 * Kinetic App Theme Configuration
 * Updated to use the centralized design system
 */

import { DesignSystem } from './designSystem';

// Legacy color mapping for backward compatibility
export const Colors = {
  light: {
    text: DesignSystem.Colors.foreground,
    background: DesignSystem.Colors.background,
    tint: DesignSystem.Colors.primary,
    icon: DesignSystem.Colors.gray[400],
    tabIconDefault: DesignSystem.Colors.gray[400],
    tabIconSelected: DesignSystem.Colors.primary,
  },
  dark: {
    text: DesignSystem.Colors.foreground,
    background: DesignSystem.Colors.background,
    tint: DesignSystem.Colors.primary,
    icon: DesignSystem.Colors.gray[400],
    tabIconDefault: DesignSystem.Colors.gray[400],
    tabIconSelected: DesignSystem.Colors.primary,
  },
};

// Use design system fonts
export const Fonts = DesignSystem.Typography.fonts;

// Re-export design system for easy access
export { DesignSystem } from './designSystem';
