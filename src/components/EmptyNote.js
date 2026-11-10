// Catatan kecil untuk bagian yang kosong (mis. "Tidak ada pelajaran hari ini"). Pemilik: PJ-1.
// Lebih ringan daripada EmptyState: dipakai di dalam layar yang punya banyak bagian.
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, fontSize, radius, spacing } from '../theme';

export default function EmptyNote({ message, icon = 'sparkles-outline', style }) {
  return (
    <View style={[styles.box, style]}>
      <Ionicons name={icon} size={18} color={colors.primary} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.lavenderBorder,
    backgroundColor: 'rgba(255,255,255,0.6)',
    marginBottom: spacing.sm,
  },
  text: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.caption + 1, color: colors.textMuted },
});