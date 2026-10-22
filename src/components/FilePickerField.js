// Kotak "Pilih berkas" (expo-document-picker), sesuai mockup Detail Tugas. Pemilik: PJ-4.
// type: MIME yang diizinkan, mis. ['application/pdf', 'application/zip'].
// file: aset terpilih { uri, name, mimeType, size } atau null. onChange(file).
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { MAX_UPLOAD_BYTES } from '../lib/supabase';
import { colors, fontSize, radius, spacing } from '../theme';

function formatSize(bytes) {
  if (!bytes) return null;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function FilePickerField({ title = 'Pilih berkas', hint, type = '*/*', file, onChange, error, style }) {
  async function handlePick() {
    const result = await DocumentPicker.getDocumentAsync({ type, copyToCacheDirectory: true, multiple: false });
    if (result.canceled) return;
    onChange(result.assets[0]);
  }

  const tooBig = file?.size > MAX_UPLOAD_BYTES;

  return (
    <View style={style}>
      <Pressable
        onPress={handlePick}
        accessibilityRole="button"
        accessibilityLabel={file ? `Ganti berkas ${file.name}` : title}
        style={({ pressed }) => [styles.box, (error || tooBig) && styles.boxError, pressed && styles.pressed]}
      >
        <View style={styles.icon}>
          <Ionicons name={file ? 'document-text-outline' : 'arrow-up'} size={18} color={colors.violet} />
        </View>
        <View style={styles.text}>
          <Text style={styles.title} numberOfLines={1}>
            {file ? file.name : title}
          </Text>
          <Text style={styles.hint} numberOfLines={2}>
            {file ? [formatSize(file.size), 'Ketuk untuk mengganti'].filter(Boolean).join(' · ') : hint}
          </Text>
        </View>
        {file ? (
          <Pressable onPress={() => onChange(null)} hitSlop={10} accessibilityLabel="Hapus berkas terpilih">
            <Ionicons name="close-circle" size={20} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </Pressable>
      {tooBig ? <Text style={styles.error}>Ukuran berkas maksimal 50 MB.</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    paddingVertical: spacing.md + 4,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    backgroundColor: colors.primarySoft,
  },
  boxError: { borderColor: colors.danger },
  pressed: { opacity: 0.7 },
  icon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  text: { flex: 1 },
  title: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  hint: { fontSize: fontSize.caption - 1, color: colors.textMuted, marginTop: 2 },
  error: { color: colors.danger, fontSize: fontSize.caption, marginTop: spacing.xs },
});
