import { View, type ViewProps } from 'react-native';
import { DesignSystem } from '../constants/designSystem';
import { useThemeColor } from '@/hooks/use-theme-color';

export type ThemedViewProps = ViewProps & {
  lightColor?: string;
  darkColor?: string;
  variant?: 'default' | 'card' | 'surface';
};

export function ThemedView({
  style,
  lightColor,
  darkColor,
  variant = 'default',
  ...otherProps
}: ThemedViewProps) {
  const backgroundColor = useThemeColor({ light: lightColor, dark: darkColor }, 'background');

  const getVariantStyle = () => {
    switch (variant) {
      case 'card':
        return DesignSystem.ComponentStyles.card;
      case 'surface':
        return {
          backgroundColor: DesignSystem.Colors.card,
          borderRadius: DesignSystem.BorderRadius.md,
        };
      default:
        return {};
    }
  };

  return (
    <View
      style={[
        { backgroundColor },
        getVariantStyle(),
        style
      ]}
      {...otherProps}
    />
  );
}
