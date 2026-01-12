import { Text, StyleSheet, TextStyle } from 'react-native';
import { DesignSystem } from '../../constants/designSystem';

interface TypographyProps {
    children: React.ReactNode;
    variant?: 'h1' | 'h2' | 'h3' | 'h4' | 'body' | 'caption' | 'overline';
    color?: 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'destructive' | 'muted';
    weight?: 'normal' | 'medium' | 'semibold' | 'bold';
    align?: 'left' | 'center' | 'right';
    style?: TextStyle;
}

export function Typography({
    children,
    variant = 'body',
    color = 'primary',
    weight,
    align = 'left',
    style,
}: TypographyProps) {
    const getVariantStyle = () => {
        switch (variant) {
            case 'h1':
                return {
                    fontSize: DesignSystem.Typography.sizes['3xl'],
                    fontWeight: DesignSystem.Typography.weights.bold,
                    lineHeight: DesignSystem.Typography.sizes['3xl'] * DesignSystem.Typography.lineHeights.tight,
                    letterSpacing: DesignSystem.Typography.letterSpacing.tight,
                };
            case 'h2':
                return {
                    fontSize: DesignSystem.Typography.sizes['2xl'],
                    fontWeight: DesignSystem.Typography.weights.bold,
                    lineHeight: DesignSystem.Typography.sizes['2xl'] * DesignSystem.Typography.lineHeights.tight,
                };
            case 'h3':
                return {
                    fontSize: DesignSystem.Typography.sizes.xl,
                    fontWeight: DesignSystem.Typography.weights.semibold,
                    lineHeight: DesignSystem.Typography.sizes.xl * DesignSystem.Typography.lineHeights.normal,
                };
            case 'h4':
                return {
                    fontSize: DesignSystem.Typography.sizes.lg,
                    fontWeight: DesignSystem.Typography.weights.semibold,
                    lineHeight: DesignSystem.Typography.sizes.lg * DesignSystem.Typography.lineHeights.normal,
                };
            case 'body':
                return {
                    fontSize: DesignSystem.Typography.sizes.base,
                    fontWeight: DesignSystem.Typography.weights.normal,
                    lineHeight: DesignSystem.Typography.sizes.base * DesignSystem.Typography.lineHeights.normal,
                };
            case 'caption':
                return {
                    fontSize: DesignSystem.Typography.sizes.sm,
                    fontWeight: DesignSystem.Typography.weights.normal,
                    lineHeight: DesignSystem.Typography.sizes.sm * DesignSystem.Typography.lineHeights.normal,
                };
            case 'overline':
                return {
                    fontSize: DesignSystem.Typography.sizes.xs,
                    fontWeight: DesignSystem.Typography.weights.medium,
                    lineHeight: DesignSystem.Typography.sizes.xs * DesignSystem.Typography.lineHeights.normal,
                    textTransform: 'uppercase' as const,
                    letterSpacing: DesignSystem.Typography.letterSpacing.wide,
                };
            default:
                return {};
        }
    };

    const getColorStyle = () => {
        switch (color) {
            case 'primary':
                return { color: DesignSystem.Colors.foreground };
            case 'secondary':
                return { color: DesignSystem.Colors.gray[400] };
            case 'accent':
                return { color: DesignSystem.Colors.accent };
            case 'success':
                return { color: DesignSystem.Colors.success };
            case 'warning':
                return { color: DesignSystem.Colors.warning };
            case 'destructive':
                return { color: DesignSystem.Colors.destructive };
            case 'muted':
                return { color: DesignSystem.Colors.gray[500] };
            default:
                return { color: DesignSystem.Colors.foreground };
        }
    };

    const getWeightStyle = () => {
        if (!weight) return {};
        return { fontWeight: DesignSystem.Typography.weights[weight] };
    };

    const getAlignStyle = () => {
        return { textAlign: align };
    };

    return (
        <Text
            style={[
                getVariantStyle(),
                getColorStyle(),
                getWeightStyle(),
                getAlignStyle(),
                style,
            ]}
        >
            {children}
        </Text>
    );
}

// Convenience components for common use cases
export const Heading1 = (props: Omit<TypographyProps, 'variant'>) => (
    <Typography {...props} variant="h1" />
);

export const Heading2 = (props: Omit<TypographyProps, 'variant'>) => (
    <Typography {...props} variant="h2" />
);

export const Heading3 = (props: Omit<TypographyProps, 'variant'>) => (
    <Typography {...props} variant="h3" />
);

export const Heading4 = (props: Omit<TypographyProps, 'variant'>) => (
    <Typography {...props} variant="h4" />
);

export const Body = (props: Omit<TypographyProps, 'variant'>) => (
    <Typography {...props} variant="body" />
);

export const Caption = (props: Omit<TypographyProps, 'variant'>) => (
    <Typography {...props} variant="caption" />
);

export const Overline = (props: Omit<TypographyProps, 'variant'>) => (
    <Typography {...props} variant="overline" />
);

export default Typography;