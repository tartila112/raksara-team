// Kartu konten putih membulat dengan bayangan lembut. Pemilik: PJ-1.
// onPress opsional: kartu bisa ditekan (mengecil sedikit saat ditekan).
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, shadow, spacing } from '../theme';

export default function Card({ children, onPress, style }) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#F1ECFB',
    borderRadius: radius.lg,
    padding: spacing.md + 2,
    marginBottom: spacing.md,
    ...shadow.soft,
  },
  pressed: { transform: [{ scale: 0.98 }], opacity: 0.95 },
});