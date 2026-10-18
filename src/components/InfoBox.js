// Kotak informasi berwarna (mis. "Setelah bergabung", "Bagikan kode ini ke siswa"). Pemilik: PJ-4.
// tone: 'lavender' | 'cream' | 'mint'
import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, radius, spacing } from '../theme';

const TONES = {
  lavender: { backgroundColor: colors.lavender },
  cream: { backgroundColor: colors.cream },
  mint: { backgroundColor: colors.mint },
};

export default function InfoBox({ title, message, tone = 'lavender', style }) {
  return (
    <View style={[styles.box, TONES[tone], style]}>
      {title ? <Text style={styles.title}>{title}</Text> : null}
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.md, padding: spacing.md },
  title: { fontSize: fontSize.body, fontWeight: '700', color: colors.text, marginBottom: spacing.xs },
  message: { fontSize: fontSize.caption, color: colors.textMuted, lineHeight: 18 },
});
