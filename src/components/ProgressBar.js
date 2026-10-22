// Bilah progres (mis. nomor soal latihan, posisi video). Pemilik: PJ-4.
// value: 0–1.
import { StyleSheet, View } from 'react-native';
import { colors, radius } from '../theme';

export default function ProgressBar({ value, height = 8, style }) {
  const percent = `${Math.round(Math.min(Math.max(value || 0, 0), 1) * 100)}%`;
  return (
    <View
      style={[styles.track, { height }, style]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round((value || 0) * 100) }}
    >
      <View style={[styles.fill, { width: percent }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { backgroundColor: colors.lavender, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.violet, borderRadius: radius.pill },
});
