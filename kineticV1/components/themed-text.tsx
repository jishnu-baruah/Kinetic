import { StyleSheet, Text, type TextProps } from 'react-native';
import { DesignSystem } from '../constants/designSystem';
import { useThemeColor } from '@/hooks/use-theme-color';

export type ThemedTextProps = TextProps & {
  lightColor?: string;
  darkColor?: string;
  type?: 'default' | 'title' | 'defaultSemiBold' | 'subtitle' | 'link' | 'caption' | 'overline';
};

export function ThemedText({
  style,
  lightColor,
  darkColor,
  type = 'default',
  ...rest
}: ThemedTextProps) {
  const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');

  return (
    <Text
      style={[
        { color },
        type === 'default' ? styles.default : undefined,
        type === 'title' ? styles.title : undefined,
        type === 'defaultSemiBold' ? styles.defaultSemiBold : undefined,
        type === 'subtitle' ? styles.subtitle : undefined,
        type === 'link' ? styles.link : undefined,
        type === 'caption' ? styles.caption : undefined,
        type === 'overline' ? styles.overline : undefined,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  default: {
    fontSize: DesignSystem.Typography.sizes.base,
    lineHeight: DesignSystem.Typography.sizes.base * DesignSystem.Typography.lineHeights.normal,
    fontWeight: DesignSystem.Typography.weights.normal,
  },
  defaultSemiBold: {
    fontSize: DesignSystem.Typography.sizes.base,
    lineHeight: DesignSystem.Typography.sizes.base * DesignSystem.Typography.lineHeights.normal,
    fontWeight: DesignSystem.Typography.weights.semibold,
  },
  title: {
    fontSize: DesignSystem.Typography.sizes['3xl'],
    fontWeight: DesignSystem.Typography.weights.bold,
    lineHeight: DesignSystem.Typography.sizes['3xl'] * DesignSystem.Typography.lineHeights.tight,
    letterSpacing: DesignSystem.Typography.letterSpacing.tight,
  },
  subtitle: {
    fontSize: DesignSystem.Typography.sizes.xl,
    fontWeight: DesignSystem.Typography.weights.bold,
    lineHeight: DesignSystem.Typography.sizes.xl * DesignSystem.Typography.lineHeights.normal,
  },
  link: {
    fontSize: DesignSystem.Typography.sizes.base,
    lineHeight: DesignSystem.Typography.sizes.base * DesignSystem.Typography.lineHeights.relaxed,
    color: DesignSystem.Colors.primary,
  },
  caption: {
    fontSize: DesignSystem.Typography.sizes.sm,
    lineHeight: DesignSystem.Typography.sizes.sm * DesignSystem.Typography.lineHeights.normal,
    color: DesignSystem.Colors.gray[400],
  },
  overline: {
    fontSize: DesignSystem.Typography.sizes.xs,
    lineHeight: DesignSystem.Typography.sizes.xs * DesignSystem.Typography.lineHeights.normal,
    fontWeight: DesignSystem.Typography.weights.medium,
    textTransform: 'uppercase',
    letterSpacing: DesignSystem.Typography.letterSpacing.wide,
    color: DesignSystem.Colors.gray[500],
  },
});
