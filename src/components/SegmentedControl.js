// Dua/lebih pilihan berdampingan, mis. "Teks | Video" di Detail Materi. Pemilik: PJ-1.
// options: [{ value, label, disabled? }]. Pilihan aktif berupa pil putih di atas jalur ungu muda.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, fontSize, radius, shadow, spacing } from '../theme';

export default function SegmentedControl({ options, value, onChange, style }) {
  return (
    <View style={[styles.track, style]} accessibilityRole="tablist">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => !active && !option.disabled && onChange(option.value)}
            disabled={option.disabled}
            accessibilityRole="tab"
            accessibilityState={{ selected: active, disabled: option.disabled }}
            style={[styles.segment, active && styles.active, option.disabled && styles.disabled]}
          >
            <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
  },
  segment: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm + 2, borderRadius: radius.pill },
  active: { backgroundColor: colors.white, ...shadow.soft },
  disabled: { opacity: 0.45 },
  label: { fontFamily: fonts.bold, fontSize: fontSize.body, color: colors.textMuted },
  labelActive: { color: colors.primaryDark, fontFamily: fonts.extrabold },
});