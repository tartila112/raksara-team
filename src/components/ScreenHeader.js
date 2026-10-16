// Judul dan subjudul di bagian atas layar. Pemilik: PJ-4.
import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, spacing } from '../theme';

export default function ScreenHeader({ title, subtitle }) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.lg },
  title: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs },
});
