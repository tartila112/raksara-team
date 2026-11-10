// Pilihan dropdown (mis. Mata pelajaran, Tahun ajaran). Pemilik: PJ-1.
// options: array string. Membuka daftar pilihan di lembar bawah.
import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, fontSize, radius, spacing } from '../theme';

export default function SelectInput({ label, hint, error, placeholder = 'Pilih', value, options, onChange, style }) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrapper, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.field, error && styles.fieldError, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={label ? `${label}: ${value || placeholder}` : value || placeholder}
      >
        <Text style={[styles.value, !value && styles.placeholder]} numberOfLines={1}>
          {value || placeholder}
        </Text>
        <View style={styles.chevron}>
          <Ionicons name="chevron-down" size={16} color={colors.primary} />
        </View>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Tutup pilihan" />
        <View style={[styles.sheet, { paddingBottom: spacing.lg + insets.bottom }]}>
          <View style={styles.handle} />
          <Text style={styles.sheetTitle}>{label ?? placeholder}</Text>
          <FlatList
            data={options}
            keyExtractor={(item) => item}
            renderItem={({ item }) => {
              const selected = item === value;
              return (
                <Pressable
                  style={({ pressed }) => [styles.option, selected && styles.optionActive, pressed && styles.pressed]}
                  onPress={() => {
                    onChange(item);
                    setOpen(false);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                >
                  <Text style={[styles.optionText, selected && styles.optionSelected]}>{item}</Text>
                  {selected ? <Ionicons name="checkmark-circle" size={20} color={colors.primary} /> : null}
                </Pressable>
              );
            }}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.md },
  label: { fontFamily: fonts.bold, fontSize: fontSize.body, color: colors.text, marginBottom: spacing.sm },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 52,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.white,
  },
  fieldError: { borderColor: colors.danger },
  pressed: { opacity: 0.75 },
  value: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.body, color: colors.text },
  placeholder: { color: '#ABA6C2' },
  chevron: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lavender,
  },
  hint: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: fontSize.caption, marginTop: spacing.xs + 2 },
  error: { fontFamily: fonts.semibold, color: colors.danger, fontSize: fontSize.caption, marginTop: spacing.xs + 2 },

  backdrop: { flex: 1, backgroundColor: 'rgba(42,35,80,0.35)' },
  sheet: {
    maxHeight: '65%',
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  sheetTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.subtitle, color: colors.text, marginBottom: spacing.sm },
  option: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md - 2,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.xs,
  },
  optionActive: { backgroundColor: colors.lavender },
  optionText: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.body, color: colors.text },
  optionSelected: { fontFamily: fonts.extrabold, color: colors.primaryDark },
});