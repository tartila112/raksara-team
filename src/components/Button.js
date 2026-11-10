// Tombol aplikasi. Pemilik: PJ-1.
// variant: 'primary' (gradasi ungu→pink→oranye) | 'secondary' (putih, garis & teks ungu) | 'outline' (putih, abu)
// icon: nama ikon Ionicons opsional, tampil di lingkaran putih di kanan (mis. 'arrow-forward').
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, fonts, fontSize, gradients, radius, shadow, spacing } from '../theme';

export default function Button({ title, onPress, variant = 'primary', icon, loading = false, disabled = false, style }) {
  const isPrimary = variant === 'primary';
  const isDisabled = disabled || loading;

  function handlePress(event) {
    if (isPrimary) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress?.(event);
  }

  const content = loading ? (
    <ActivityIndicator color={isPrimary ? colors.white : colors.primary} />
  ) : (
    <View style={styles.row}>
      <Text style={[styles.label, styles[`${variant}Label`]]} numberOfLines={1}>
        {title}
      </Text>
      {icon ? (
        <View style={[styles.iconCircle, !isPrimary && styles.iconCircleLight]}>
          <Ionicons name={icon} size={16} color={isPrimary ? colors.pink : colors.primary} />
        </View>
      ) : null}
    </View>
  );

  return (
    <Pressable
      onPress={handlePress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        isPrimary && !isDisabled && shadow.strong,
        pressed && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {isPrimary ? (
        <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.inner}>
          {content}
        </LinearGradient>
      ) : (
        <View style={[styles.inner, styles[variant]]}>{content}</View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.pill },
  inner: {
    minHeight: 52,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  secondary: { borderWidth: 1.5, borderColor: colors.lavenderBorder, backgroundColor: colors.white },
  outline: { borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.white },
  pressed: { transform: [{ scale: 0.97 }] },
  disabled: { opacity: 0.5 },

  label: { fontFamily: fonts.extrabold, fontSize: fontSize.body + 1 },
  primaryLabel: { color: colors.white },
  secondaryLabel: { color: colors.primaryDark },
  outlineLabel: { color: colors.text },

  iconCircle: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    marginLeft: spacing.sm + 2,
    marginRight: -spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  iconCircleLight: { backgroundColor: colors.lavender },
});