// Baris atas layar onboarding: tombol kembali + "Langkah 1 / 2" atau lencana "Selesai". Pemilik: PJ-4.
// step: teks di kanan (mis. 'Langkah 1 / 2'). done: tampilkan lencana "Selesai".
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fontSize, radius, spacing } from '../theme';

export default function StepHeader({ step, done = false }) {
  const navigation = useNavigation();

  return (
    <View style={styles.row}>
      {navigation.canGoBack() ? (
        <Pressable onPress={navigation.goBack} hitSlop={12} accessibilityLabel="Kembali">
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
      ) : (
        <View />
      )}
      {done ? (
        <Text style={styles.badge}>Selesai</Text>
      ) : step ? (
        <Text style={styles.step}>{step}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 32,
    marginBottom: spacing.lg,
  },
  step: { fontSize: fontSize.caption + 1, color: colors.text },
  badge: {
    fontSize: fontSize.caption,
    fontWeight: '700',
    color: colors.successDark,
    backgroundColor: colors.mint,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
});
