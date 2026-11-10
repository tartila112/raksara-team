// Judul dan subjudul di bagian atas isi layar. Pemilik: PJ-4 (tampilan baru: PJ-1).
// Di layar yang sudah punya header navigasi, cukup isi subtitle (judul sudah ada di header).
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, fontSize, spacing } from '../theme';

export default function ScreenHeader({ title, subtitle, style }) {
  return (
    <View style={[styles.wrapper, style]}>
      {title ? <Text style={styles.title}>{title}</Text> : null}
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.lg },
  title: { fontFamily: fonts.black, fontSize: fontSize.heading, color: colors.text },
  subtitle: { fontFamily: fonts.regular, fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs, lineHeight: 21 },
});