// Tampilan saat data kosong, dengan maskot Raksa. Pemilik: PJ-1.
// mood: ekspresi maskot (default 'think'). mascot={false} untuk tanpa maskot (mis. di dalam kartu kecil).
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, fontSize, spacing } from '../theme';
import Mascot from './Mascot';

export default function EmptyState({ title = 'Belum ada data', message, mood = 'think', mascot = true }) {
  return (
    <View style={styles.wrapper}>
      {mascot ? <Mascot size={96} mood={mood} style={styles.mascot} /> : null}
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', paddingVertical: spacing.lg, paddingHorizontal: spacing.md },
  mascot: { marginBottom: spacing.sm },
  title: { fontFamily: fonts.extrabold, fontSize: fontSize.subtitle, color: colors.text, textAlign: 'center' },
  message: {
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
    color: colors.textMuted,
    marginTop: spacing.xs,
    textAlign: 'center',
    lineHeight: 21,
  },
});