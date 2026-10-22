// Pilihan berbentuk chip (mis. jenis materi, tipe tugas, kunci jawaban). Pemilik: PJ-4.
// options: [{ value, label }]. value: nilai terpilih. onChange(value).
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, radius, spacing } from '../theme';

export default function ChoiceChips({ label, hint, error, options, value, onChange, style }) {
  return (
    <View style={[styles.wrapper, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.row}>
        {options.map((option) => {
          const active = option.value === value;
          return (
            <Pressable
              key={String(option.value)}
              onPress={() => onChange(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{option.label}</Text>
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
  label: { fontSize: fontSize.body, color: colors.text, marginBottom: spacing.sm, fontWeight: '600' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    backgroundColor: colors.background,
  },
  chipActive: { backgroundColor: colors.dark, borderColor: colors.dark },
  chipText: { fontSize: fontSize.caption + 1, color: colors.text },
  chipTextActive: { color: colors.background, fontWeight: '600' },
  hint: { color: colors.textMuted, fontSize: fontSize.caption - 1, marginTop: spacing.xs },
  error: { color: colors.danger, fontSize: fontSize.caption, marginTop: spacing.xs },
});
