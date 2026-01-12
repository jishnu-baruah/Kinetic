import { StyleSheet } from 'react-native';
import { DesignSystem } from '../constants/designSystem';

// Global styles that can be reused across the app
export const GlobalStyles = StyleSheet.create({
    // Container Styles
    container: {
        flex: 1,
        backgroundColor: DesignSystem.Colors.background,
    },

    safeContainer: {
        flex: 1,
        backgroundColor: DesignSystem.Colors.background,
        paddingTop: DesignSystem.Layout.safeAreaTop,
    },

    contentContainer: {
        flex: 1,
        padding: DesignSystem.Layout.containerPadding,
    },

    scrollContainer: {
        flexGrow: 1,
        padding: DesignSystem.Layout.containerPadding,
    },

    // Layout Styles
    row: {
        flexDirection: 'row',
        alignItems: 'center',
    },

    rowBetween: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },

    column: {
        flexDirection: 'column',
    },

    center: {
        alignItems: 'center',
        justifyContent: 'center',
    },

    // Spacing Utilities
    marginXs: { margin: DesignSystem.Spacing.xs },
    marginSm: { margin: DesignSystem.Spacing.sm },
    marginMd: { margin: DesignSystem.Spacing.md },
    marginBase: { margin: DesignSystem.Spacing.base },
    marginLg: { margin: DesignSystem.Spacing.lg },
    marginXl: { margin: DesignSystem.Spacing.xl },

    paddingXs: { padding: DesignSystem.Spacing.xs },
    paddingSm: { padding: DesignSystem.Spacing.sm },
    paddingMd: { padding: DesignSystem.Spacing.md },
    paddingBase: { padding: DesignSystem.Spacing.base },
    paddingLg: { padding: DesignSystem.Spacing.lg },
    paddingXl: { padding: DesignSystem.Spacing.xl },

    // Margin Top/Bottom
    marginTopXs: { marginTop: DesignSystem.Spacing.xs },
    marginTopSm: { marginTop: DesignSystem.Spacing.sm },
    marginTopMd: { marginTop: DesignSystem.Spacing.md },
    marginTopBase: { marginTop: DesignSystem.Spacing.base },
    marginTopLg: { marginTop: DesignSystem.Spacing.lg },
    marginTopXl: { marginTop: DesignSystem.Spacing.xl },

    marginBottomXs: { marginBottom: DesignSystem.Spacing.xs },
    marginBottomSm: { marginBottom: DesignSystem.Spacing.sm },
    marginBottomMd: { marginBottom: DesignSystem.Spacing.md },
    marginBottomBase: { marginBottom: DesignSystem.Spacing.base },
    marginBottomLg: { marginBottom: DesignSystem.Spacing.lg },
    marginBottomXl: { marginBottom: DesignSystem.Spacing.xl },

    // Text Styles
    textCenter: { textAlign: 'center' },
    textLeft: { textAlign: 'left' },
    textRight: { textAlign: 'right' },

    textPrimary: { color: DesignSystem.Colors.foreground },
    textSecondary: { color: DesignSystem.Colors.gray[400] },
    textMuted: { color: DesignSystem.Colors.gray[500] },
    textAccent: { color: DesignSystem.Colors.accent },
    textSuccess: { color: DesignSystem.Colors.success },
    textWarning: { color: DesignSystem.Colors.warning },
    textDestructive: { color: DesignSystem.Colors.destructive },

    // Border Styles
    border: {
        borderWidth: 1,
        borderColor: DesignSystem.Colors.border,
    },

    borderTop: {
        borderTopWidth: 1,
        borderTopColor: DesignSystem.Colors.border,
    },

    borderBottom: {
        borderBottomWidth: 1,
        borderBottomColor: DesignSystem.Colors.border,
    },

    borderRadius: {
        borderRadius: DesignSystem.BorderRadius.md,
    },

    borderRadiusSm: {
        borderRadius: DesignSystem.BorderRadius.sm,
    },

    borderRadiusLg: {
        borderRadius: DesignSystem.BorderRadius.lg,
    },

    // Shadow Styles
    shadowSm: DesignSystem.Shadows.sm,
    shadowBase: DesignSystem.Shadows.base,
    shadowMd: DesignSystem.Shadows.md,
    shadowLg: DesignSystem.Shadows.lg,

    // Background Styles
    backgroundPrimary: { backgroundColor: DesignSystem.Colors.background },
    backgroundCard: { backgroundColor: DesignSystem.Colors.card },
    backgroundAccent: { backgroundColor: DesignSystem.Colors.accent },
    backgroundSuccess: { backgroundColor: DesignSystem.Colors.success },
    backgroundWarning: { backgroundColor: DesignSystem.Colors.warning },
    backgroundDestructive: { backgroundColor: DesignSystem.Colors.destructive },

    // Opacity Styles
    opacityDisabled: { opacity: DesignSystem.Animations.disabledOpacity },
    opacityActive: { opacity: DesignSystem.Animations.activeOpacity },

    // Common Component Styles
    fullWidth: { width: '100%' },
    fullHeight: { height: '100%' },
    flex1: { flex: 1 },

    // Status Styles
    statusConnected: {
        backgroundColor: DesignSystem.Colors.status.connected,
    },
    statusConnecting: {
        backgroundColor: DesignSystem.Colors.status.connecting,
    },
    statusDisconnected: {
        backgroundColor: DesignSystem.Colors.status.disconnected,
    },
    statusRecording: {
        backgroundColor: DesignSystem.Colors.status.recording,
    },
    statusCalibrating: {
        backgroundColor: DesignSystem.Colors.status.calibrating,
    },
});

// Utility functions for dynamic styles
export const createSpacing = (multiplier: number) => ({
    margin: DesignSystem.Spacing.base * multiplier,
});

export const createPadding = (multiplier: number) => ({
    padding: DesignSystem.Spacing.base * multiplier,
});

export const createBorderRadius = (size: keyof typeof DesignSystem.BorderRadius) => ({
    borderRadius: DesignSystem.BorderRadius[size],
});

export const createShadow = (level: keyof typeof DesignSystem.Shadows) =>
    DesignSystem.Shadows[level];

export default GlobalStyles;