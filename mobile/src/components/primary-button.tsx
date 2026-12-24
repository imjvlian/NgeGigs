import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { colors, typography } from '@/theme';

export interface PrimaryButtonProps {
  title: string;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}

function ButtonBase({
  title,
  onPress,
  disabled = false,
  loading = false,
  style,
  variant,
}: PrimaryButtonProps & { variant: 'primary' | 'secondary' }) {
  const isDisabled = disabled || loading || !onPress;
  const spinnerColor = variant === 'primary' ? colors.onPrimary : colors.primary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      accessibilityLabel={title}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' ? styles.primary : styles.secondary,
        pressed && !isDisabled ? styles.pressed : null,
        isDisabled && !loading ? styles.disabled : null,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={spinnerColor} size="small" />
      ) : (
        <Text
          style={[
            styles.text,
            variant === 'primary' ? styles.textPrimary : styles.textSecondary,
          ]}
          numberOfLines={1}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

/** CTA utama lime. Teks selalu hitam di atas lime. */
export function PrimaryButton(props: PrimaryButtonProps) {
  return <ButtonBase {...props} variant="primary" />;
}

/** Aksi sekunder permukaan gelap dengan border. */
export function SecondaryButton(props: PrimaryButtonProps) {
  return <ButtonBase {...props} variant="secondary" />;
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  primary: {
    backgroundColor: colors.primary,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.8,
  },
  disabled: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.border,
  },
  text: {
    ...typography.body,
    fontWeight: '700',
  },
  textPrimary: {
    color: colors.onPrimary,
  },
  textSecondary: {
    color: colors.textPrimary,
  },
});
