// Tombol utama aplikasi. Pemilik: PJ-4.
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors, fontSize, radius, spacing } from '../theme';

export default function Button({ title, onPress, variant = 'primary', loading = false, disabled = false, style }) {
  const isOutline = variant === 'outline';
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        isOutline ? styles.outline : styles.primary,
        (pressed || isDisabled) && styles.dimmed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isOutline ? colors.dark : colors.background} />
      ) : (
        <Text style={[styles.label, isOutline && styles.labelOutline]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingVertical: spacing.md - 2,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
  },
  primary: { backgroundColor: colors.dark },
  outline: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
  dimmed: { opacity: 0.6 },
  label: { color: colors.background, fontSize: fontSize.subtitle, fontWeight: '600' },
  labelOutline: { color: colors.dark },
});
