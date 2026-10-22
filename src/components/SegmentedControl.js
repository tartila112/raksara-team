// Dua/lebih pilihan berdampingan, mis. "Teks | Video" di Detail Materi. Pemilik: PJ-4.
// options: [{ value, label, disabled? }]. Pilihan aktif berwarna gelap, sesuai mockup.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, radius, spacing } from '../theme';

export default function SegmentedControl({ options, value, onChange, style }) {
  return (
    <View style={[styles.row, style]} accessibilityRole="tablist">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => !active && !option.disabled && onChange(option.value)}
            disabled={option.disabled}
            accessibilityRole="tab"
            accessibilityState={{ selected: active, disabled: option.disabled }}
            style={[styles.segment, active ? styles.active : styles.inactive, option.disabled && styles.disabled]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  segment: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm + 2, borderRadius: radius.pill },
  active: { backgroundColor: colors.dark },
  inactive: { backgroundColor: colors.lavender },
  disabled: { opacity: 0.45 },
  label: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  labelActive: { color: colors.background },
});
