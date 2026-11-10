// Baris atas layar tanpa header bawaan: tombol kembali bulat + keterangan langkah di kanan.
// Pemilik: PJ-4 (tampilan baru: PJ-1).
// step: teks di kanan (mis. 'Langkah 1 / 2' atau 'Soal 3/10'). done: tampilkan lencana "Selesai".
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, fontSize, radius, shadow, spacing } from '../theme';

export default function StepHeader({ step, done = false }) {
  const navigation = useNavigation();

  return (
    <View style={styles.row}>
      {navigation.canGoBack() ? (
        <Pressable
          onPress={navigation.goBack}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Kembali"
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={20} color={colors.primaryDark} />
        </Pressable>
      ) : (
        <View />
      )}
      {done ? (
        <View style={[styles.pill, styles.donePill]}>
          <Ionicons name="checkmark-circle" size={14} color={colors.successDark} />
          <Text style={[styles.pillText, styles.doneText]}>Selesai</Text>
        </View>
      ) : step ? (
        <View style={styles.pill}>
          <Text style={styles.pillText}>{step}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 40,
    marginBottom: spacing.lg,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.soft,
  },
  pressed: { transform: [{ scale: 0.92 }] },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
  },
  pillText: { fontFamily: fonts.bold, fontSize: fontSize.caption, color: colors.primaryDark },
  donePill: { backgroundColor: colors.mint },
  doneText: { color: colors.successDark },
});