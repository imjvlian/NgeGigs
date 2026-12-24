import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, typography } from '@/theme';

export type BadgeVariant = 'primary' | 'warning' | 'danger' | 'neutral' | 'outline';

export interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  style?: StyleProp<ViewStyle>;
}

const variantStyles: Record<BadgeVariant, { container: ViewStyle; text: string }> = {
  primary: { container: { backgroundColor: colors.primary }, text: colors.onPrimary },
  warning: { container: { backgroundColor: colors.warning }, text: colors.onPrimary },
  danger: {
    container: { backgroundColor: colors.surfaceRaised, borderColor: colors.danger },
    text: colors.danger,
  },
  neutral: {
    container: { backgroundColor: colors.surfaceRaised, borderColor: colors.border },
    text: colors.textSecondary,
  },
  outline: {
    container: { backgroundColor: 'transparent', borderColor: colors.primary },
    text: colors.primary,
  },
};

export function Badge({ label, variant = 'neutral', style }: BadgeProps) {
  const colorsForVariant = variantStyles[variant];
  return (
    <View style={[styles.base, colorsForVariant.container, style]}>
      <Text style={[styles.text, { color: colorsForVariant.text }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  text: {
    ...typography.caption,
    fontWeight: '700',
  },
});
