// Pilihan berbentuk chip (mis. jenis materi, tipe tugas, kunci jawaban). Pemilik: PJ-1.
// options: [{ value, label }]. value: nilai terpilih. onChange(value).
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, fontSize, gradients, radius, spacing } from '../theme';

export default function ChoiceChips({ label, hint, error, options, value, onChange, style }) {
  return (
    <View style={[styles.wrapper, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.row} accessibilityRole="radiogroup">
        {options.map((option) => {
          const active = option.value === value;
          return (
            <Pressable
              key={String(option.value)}
              onPress={() => onChange(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              style={({ pressed }) => [styles.chipShell, pressed && styles.pressed]}
            >
              {active ? (
                <LinearGradient colors={gradients.violet} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.chip}>
                  <Text style={[styles.chipText, styles.chipTextActive]}>{option.label}</Text>
                </LinearGradient>
              ) : (
                <View style={[styles.chip, styles.chipIdle]}>
                  <Text style={styles.chipText}>{option.label}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.md },
  label: { fontFamily: fonts.bold, fontSize: fontSize.body, color: colors.text, marginBottom: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chipShell: { borderRadius: radius.pill },
  pressed: { transform: [{ scale: 0.96 }] },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 1,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  chipIdle: { borderColor: colors.lavenderBorder, backgroundColor: colors.white },
  chipText: { fontFamily: fonts.bold, fontSize: fontSize.caption + 1, color: colors.text },
  chipTextActive: { color: colors.white },
  hint: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: fontSize.caption, marginTop: spacing.xs + 2 },
  error: { fontFamily: fonts.semibold, color: colors.danger, fontSize: fontSize.caption, marginTop: spacing.xs + 2 },
});