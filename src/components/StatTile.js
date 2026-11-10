// Kotak angka ringkasan berikon (mis. "12 Siswa"). Pemilik: PJ-1.
// tone: nama di TONES (lavender, mint, cream, rose, sky, peach). onPress opsional.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, fontSize, radius, shadow, spacing } from '../theme';
import { TONES } from '../theme/tones';

export default function StatTile({ icon, value, label, tone = 'lavender', onPress, style }) {
  const palette = TONES[tone] ?? TONES.lavender;
  const content = (
    <>
      <View style={[styles.icon, { backgroundColor: palette.bg }]}>
        <Ionicons name={icon} size={16} color={palette.ink} />
      </View>
      <Text style={styles.value} numberOfLines={1}>
        {value}
      </Text>
      <Text style={styles.label} numberOfLines={2}>
        {label}
      </Text>
    </>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [styles.tile, pressed && styles.pressed, style]}
      >
        {content}
      </Pressable>
    );
  }
  return <View style={[styles.tile, style]}>{content}</View>;
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    padding: spacing.md - 4,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#F1ECFB',
    ...shadow.soft,
  },
  pressed: { transform: [{ scale: 0.97 }] },
  icon: { width: 30, height: 30, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  value: { fontFamily: fonts.black, fontSize: fontSize.title, color: colors.text, marginTop: spacing.sm },
  label: { fontFamily: fonts.semibold, fontSize: fontSize.caption - 1, color: colors.textMuted, marginTop: 1 },
});