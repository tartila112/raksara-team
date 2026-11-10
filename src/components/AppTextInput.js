// Input teks dengan label, ikon, keterangan, dan pesan error. Pemilik: PJ-1.
// icon: nama ikon Ionicons (mis. 'mail-outline'). secure: input password dengan tombol mata.
// fieldStyle: gaya kotak input (mis. warna garis), terpisah dari style pembungkus.
//
// PENTING: saat fokus, yang boleh berubah hanya WARNA (borderColor, backgroundColor).
// Menambah/menghapus bayangan (shadow/elevation) saat fokus membuat React Native membangun ulang
// kotak input, sehingga TextInput kehilangan fokus dan keyboard batal muncul.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, fontSize, radius, spacing } from '../theme';

export default function AppTextInput({ label, hint, error, icon, secure = false, style, fieldStyle, ...inputProps }) {
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);
  const multiline = Boolean(inputProps.multiline);

  return (
    <View style={[styles.wrapper, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.field,
          multiline && styles.fieldMultiline,
          fieldStyle,
          focused && styles.fieldFocused,
          error && styles.fieldError,
        ]}
      >
        {icon ? (
          <View style={[styles.iconBox, focused && styles.iconBoxFocused]}>
            <Ionicons name={icon} size={16} color={focused ? colors.white : colors.primary} />
          </View>
        ) : null}
        <TextInput
          placeholderTextColor="#ABA6C2"
          secureTextEntry={secure && hidden}
          autoCapitalize={secure ? 'none' : inputProps.autoCapitalize}
          style={[styles.input, multiline && styles.inputMultiline]}
          {...inputProps}
          onFocus={(event) => {
            setFocused(true);
            inputProps.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            inputProps.onBlur?.(event);
          }}
        />
        {secure ? (
          <Pressable
            onPress={() => setHidden((value) => !value)}
            hitSlop={8}
            accessibilityLabel={hidden ? 'Tampilkan password' : 'Sembunyikan password'}
          >
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={19} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <View style={styles.messageRow}>
          <Ionicons name="alert-circle" size={14} color={colors.danger} />
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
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
    paddingHorizontal: spacing.sm + 4,
    backgroundColor: colors.white,
  },
  fieldMultiline: { alignItems: 'flex-start', paddingTop: spacing.sm },
  // Hanya warna — jangan tambahkan shadow/elevation di sini (lihat catatan di atas).
  fieldFocused: { borderColor: colors.primary, backgroundColor: '#FCFBFF' },
  fieldError: { borderColor: colors.danger, backgroundColor: '#FFF7F9' },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: radius.sm,
    marginRight: spacing.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lavender,
  },
  iconBoxFocused: { backgroundColor: colors.primary },
  input: {
    flex: 1,
    paddingVertical: spacing.sm + 4,
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.text,
  },
  inputMultiline: { minHeight: 110, textAlignVertical: 'top' },
  messageRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.xs + 2 },
  hint: { fontFamily: fonts.regular, color: colors.textMuted, fontSize: fontSize.caption, marginTop: spacing.xs + 2 },
  error: { fontFamily: fonts.semibold, color: colors.danger, fontSize: fontSize.caption, flexShrink: 1 },
});