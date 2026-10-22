// Input teks dengan label, ikon, keterangan, dan pesan error. Pemilik: PJ-4.
// icon: nama ikon Ionicons (mis. 'mail-outline'). secure: input password dengan tombol mata.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fontSize, radius, spacing } from '../theme';

// fieldStyle: gaya kotak input (mis. warna garis), terpisah dari style pembungkus.
export default function AppTextInput({ label, hint, error, icon, secure = false, style, fieldStyle, ...inputProps }) {
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.wrapper, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.field, fieldStyle, focused && styles.fieldFocused, error && styles.fieldError]}>
        {icon ? <Ionicons name={icon} size={18} color={colors.primaryDark} style={styles.icon} /> : null}
        <TextInput
          placeholderTextColor={colors.textMuted}
          secureTextEntry={secure && hidden}
          autoCapitalize={secure ? 'none' : inputProps.autoCapitalize}
          style={styles.input}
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
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.md },
  label: { fontSize: fontSize.body, color: colors.text, marginBottom: spacing.sm, fontWeight: '600' },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
  },
  fieldFocused: { borderColor: colors.primaryDark },
  fieldError: { borderColor: colors.danger },
  icon: { marginRight: spacing.sm },
  input: { flex: 1, paddingVertical: spacing.sm + 5, fontSize: fontSize.body, color: colors.text },
  hint: { color: colors.textMuted, fontSize: fontSize.caption - 1, marginTop: spacing.xs },
  error: { color: colors.danger, fontSize: fontSize.caption, marginTop: spacing.xs },
});
