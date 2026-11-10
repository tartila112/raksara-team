// Pil label kecil (status tugas, jenis materi). Pemilik: PJ-1.
// tone: 'mint' | 'cream' | 'lavender' | 'sky' | 'rose' | 'peach' | 'neutral'
// icon: nama ikon Ionicons opsional di depan label.
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, fontSize, radius, spacing } from '../theme';

export const BADGE_TONES = {
  mint: { box: { backgroundColor: colors.mint, borderColor: colors.mintBorder }, color: colors.successDark },
  cream: { box: { backgroundColor: colors.cream, borderColor: colors.creamBorder }, color: colors.creamText },
  lavender: { box: { backgroundColor: colors.lavender, borderColor: colors.lavenderBorder }, color: colors.primaryDark },
  sky: { box: { backgroundColor: colors.sky, borderColor: colors.skyBorder }, color: colors.skyText },
  rose: { box: { backgroundColor: colors.rose, borderColor: colors.roseBorder }, color: colors.danger },
  peach: { box: { backgroundColor: colors.peach, borderColor: colors.peachBorder }, color: '#B4541B' },
  neutral: { box: { backgroundColor: colors.surface, borderColor: colors.border }, color: colors.textMuted },
};

export default function Badge({ label, tone = 'neutral', icon, style }) {
  const palette = BADGE_TONES[tone] ?? BADGE_TONES.neutral;
  return (
    <View style={[styles.box, palette.box, style]}>
      {icon ? <Ionicons name={icon} size={12} color={palette.color} style={styles.icon} /> : null}
      <Text style={[styles.text, { color: palette.color }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
  },
  icon: { marginRight: 4 },
  text: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1 },
});