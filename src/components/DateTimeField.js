// Input tanggal atau jam dengan pemilih bawaan HP (tanpa mengetik). Pemilik: PJ-1.
// mode: 'date' | 'time'. value: Date atau null. onChange(Date).
// Android: dialog bawaan muncul langsung. iOS: lembar bawah berisi roda pilihan + tombol "Pilih".
// Web: pemilih tanggal/jam bawaan browser.
import { useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, fontSize, radius, spacing } from '../theme';
import Button from './Button';

const pad = (number) => String(number).padStart(2, '0');

export function formatDateLabel(date) {
  return date.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export function formatTimeLabel(date) {
  return `${pad(date.getHours())}.${pad(date.getMinutes())}`;
}

// ---- Web: react-native-web tidak punya pemilih tanggal, jadi memakai <input type="date|time"> browser.
const WEB_INPUT_STYLE = { position: 'absolute', left: 0, bottom: 0, width: 1, height: 1, opacity: 0, border: 0, padding: 0 };

// Date → '2026-11-26' (date) atau '07:30' (time), zona waktu perangkat.
function toInputValue(date, mode) {
  if (mode === 'time') return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Nilai <input> → Date. Bagian yang tidak diubah (jam untuk mode date, tanggal untuk mode time)
// diambil dari nilai sebelumnya, sama seperti pemilih bawaan HP.
function fromInputValue(text, mode, previous) {
  if (!text) return null;
  const date = previous ? new Date(previous) : new Date();
  if (mode === 'time') {
    const [hours, minutes] = text.split(':').map(Number);
    date.setHours(hours, minutes, 0, 0);
  } else {
    const [year, month, day] = text.split('-').map(Number);
    date.setFullYear(year, month - 1, day);
  }
  return Number.isNaN(date.getTime()) ? null : date;
}

function openWebPicker(input) {
  if (!input) return;
  try {
    input.showPicker(); // Chrome, Edge, Firefox, Safari 16+
  } catch {
    input.focus();
    input.click();
  }
}

export default function DateTimeField({
  label,
  mode = 'date',
  value,
  onChange,
  placeholder,
  hint,
  error,
  minimumDate,
  style,
}) {
  const insets = useSafeAreaInsets();
  const webInput = useRef(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => value ?? new Date());
  const isTime = mode === 'time';
  const text = value ? (isTime ? formatTimeLabel(value) : formatDateLabel(value)) : null;

  function handlePress() {
    if (Platform.OS === 'web') {
      openWebPicker(webInput.current);
      return;
    }
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: value ?? new Date(),
        mode,
        is24Hour: true,
        minimumDate,
        onChange: (event, date) => {
          if (event.type === 'set' && date) onChange(date);
        },
      });
      return;
    }
    setDraft(value ?? new Date());
    setOpen(true);
  }

  function handleConfirm() {
    onChange(draft);
    setOpen(false);
  }

  return (
    <View style={[styles.wrapper, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel={label ? `${label}: ${text ?? placeholder ?? 'belum dipilih'}` : text ?? placeholder}
        style={({ pressed }) => [styles.field, error && styles.fieldError, pressed && styles.pressed]}
      >
        <View style={styles.iconBox}>
          <Ionicons name={isTime ? 'time-outline' : 'calendar-outline'} size={16} color={colors.primary} />
        </View>
        <Text style={[styles.value, !text && styles.placeholder]} numberOfLines={1}>
          {text ?? placeholder ?? (isTime ? 'Pilih jam' : 'Pilih tanggal')}
        </Text>
        <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
      </Pressable>
      {error ? (
        <View style={styles.errorRow}>
          <Ionicons name="alert-circle" size={14} color={colors.danger} />
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}

      {/* Web: <input> HTML tersembunyi, dibuka lewat showPicker() saat kotak di atas ditekan. */}
      {Platform.OS === 'web' ? (
        <input
          ref={webInput}
          type={mode}
          value={value ? toInputValue(value, mode) : ''}
          min={minimumDate && !isTime ? toInputValue(minimumDate, mode) : undefined}
          onChange={(event) => {
            const date = fromInputValue(event.target.value, mode, value);
            if (date) onChange(date);
          }}
          tabIndex={-1}
          aria-hidden
          style={WEB_INPUT_STYLE}
        />
      ) : null}

      {Platform.OS === 'ios' ? (
        <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Tutup" />
          <View style={[styles.sheet, { paddingBottom: spacing.lg + insets.bottom }]}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>{label ?? (isTime ? 'Pilih jam' : 'Pilih tanggal')}</Text>
            <DateTimePicker
              value={draft}
              mode={mode}
              display={isTime ? 'spinner' : 'inline'}
              locale="id-ID"
              is24Hour
              minimumDate={minimumDate}
              themeVariant="light"
              accentColor={colors.primary}
              onChange={(event, date) => date && setDraft(date)}
              style={styles.picker}
            />
            <Button title="Pilih" onPress={handleConfirm} />
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.md },
  label: { fontFamily: fonts.bold, fontSize: fontSize.body, color: colors.text, marginBottom: spacing.sm },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm + 2,
    backgroundColor: colors.white,
  },
  fieldError: { borderColor: colors.danger, backgroundColor: '#FFF7F9' },
  pressed: { opacity: 0.75 },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm + 2,
  },
  value: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.body, color: colors.text },
  placeholder: { color: '#ABA6C2' },
  hint: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: fontSize.caption, marginTop: spacing.xs + 2 },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.xs + 2 },
  error: { fontFamily: fonts.semibold, color: colors.danger, fontSize: fontSize.caption },

  backdrop: { flex: 1, backgroundColor: 'rgba(42,35,80,0.35)' },
  sheet: {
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
  sheetTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.subtitle, color: colors.text },
  picker: { alignSelf: 'stretch', marginVertical: spacing.sm },
});