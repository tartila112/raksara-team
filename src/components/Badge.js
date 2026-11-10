// Pil label kecil (status tugas, jenis materi). Pemilik: PJ-4.
// tone: 'mint' | 'cream' | 'lavender' | 'sky' | 'rose' | 'neutral'
import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, radius, spacing } from '../theme';

const TONES = {
  mint: { box: { backgroundColor: colors.mint, borderColor: colors.mintBorder }, text: { color: colors.successDark } },
  cream: { box: { backgroundColor: colors.cream, borderColor: colors.creamBorder }, text: { color: '#7A5A12' } },
  lavender: { box: { backgroundColor: colors.lavender, borderColor: colors.lavenderBorder }, text: { color: colors.primaryDark } },
  sky: { box: { backgroundColor: colors.sky, borderColor: colors.sky }, text: { color: colors.skyText } },
  rose: { box: { backgroundColor: colors.rose, borderColor: colors.roseBorder }, text: { color: colors.danger } },
  neutral: { box: { backgroundColor: colors.surface, borderColor: colors.border }, text: { color: colors.textMuted } },
};

export default function Badge({ label, tone = 'neutral', style }) {
  const palette = TONES[tone] ?? TONES.neutral;
  return (
    <View style={[styles.box, palette.box, style]}>
      <Text style={[styles.text, palette.text]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
  },
  text: { fontSize: fontSize.caption - 1, fontWeight: '700' },
});
