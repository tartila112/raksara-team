// Kotak informasi berwarna dengan ikon (mis. "Setelah bergabung", "Bagikan kode ini ke siswa"). Pemilik: PJ-1.
// tone: 'lavender' | 'cream' | 'mint' | 'sky' | 'rose' | 'peach'
// icon: nama ikon Ionicons; jika tidak diisi, ikon dipilih sesuai tone. icon={null} untuk tanpa ikon.
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, fontSize, radius, spacing } from '../theme';

const TONES = {
  lavender: { bg: colors.lavender, border: colors.lavenderBorder, color: colors.primary, icon: 'information-circle' },
  cream: { bg: colors.cream, border: colors.creamBorder, color: '#E0A000', icon: 'bulb' },
  mint: { bg: colors.mint, border: colors.mintBorder, color: colors.success, icon: 'checkmark-circle' },
  sky: { bg: colors.sky, border: colors.skyBorder, color: colors.skyText, icon: 'time' },
  rose: { bg: colors.rose, border: colors.roseBorder, color: colors.danger, icon: 'alert-circle' },
  peach: { bg: colors.peach, border: colors.peachBorder, color: colors.orange, icon: 'sparkles' },
};

export default function InfoBox({ title, message, tone = 'lavender', icon, style }) {
  const palette = TONES[tone] ?? TONES.lavender;
  const iconName = icon === undefined ? palette.icon : icon;

  return (
    <View style={[styles.box, { backgroundColor: palette.bg, borderColor: palette.border }, style]}>
      {iconName ? (
        <View style={styles.iconCircle}>
          <Ionicons name={iconName} size={18} color={palette.color} />
        </View>
      ) : null}
      <View style={styles.text}>
        {title ? <Text style={styles.title}>{title}</Text> : null}
        {message ? <Text style={styles.message}>{message}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm + 4,
    backgroundColor: colors.white,
  },
  text: { flex: 1, justifyContent: 'center', minHeight: 32 },
  title: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text, marginBottom: 2 },
  message: { fontFamily: fonts.regular, fontSize: fontSize.caption + 1, color: colors.textMuted, lineHeight: 19 },
});