// Tombol utama aplikasi. Pemilik: PJ-4.
// variant: 'primary' (gelap) | 'outline' (abu) | 'secondary' (garis ungu, teks ungu)
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors, fontSize, radius, spacing } from '../theme';

export default function Button({ title, onPress, variant = 'primary', loading = false, disabled = false, style }) {
  const isPrimary = variant === 'primary';
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        (pressed || isDisabled) && styles.dimmed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? colors.background : colors.dark} />
      ) : (
        <Text style={[styles.label, styles[`${variant}Label`]]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingVertical: spacing.md - 2,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  primary: { backgroundColor: colors.dark },
  outline: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
  secondary: { borderWidth: 1, borderColor: colors.lavenderBorder, backgroundColor: colors.background },
  dimmed: { opacity: 0.6 },
  label: { fontSize: fontSize.body, fontWeight: '600' },
  primaryLabel: { color: colors.background },
  outlineLabel: { color: colors.dark },
  secondaryLabel: { color: colors.primaryDark, fontSize: fontSize.caption + 1 },
});
