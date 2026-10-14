// Tampilan saat data kosong. Pemilik: PJ-4.
import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, spacing } from '../theme';

export default function EmptyState({ title = 'Belum ada data', message }) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', paddingVertical: spacing.xl },
  title: { fontSize: fontSize.subtitle, fontWeight: '600', color: colors.text },
  message: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs, textAlign: 'center' },
});
