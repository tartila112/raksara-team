// Kotak "Pilih berkas" (expo-document-picker). Pemilik: PJ-1.
// type: MIME yang diizinkan, mis. ['application/pdf', 'application/zip'].
// file: aset terpilih { uri, name, mimeType, size } atau null. onChange(file).
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { MAX_UPLOAD_BYTES } from '../lib/supabase';
import { colors, fonts, fontSize, gradients, radius, spacing } from '../theme';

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
        style={({ pressed }) => [
          styles.box,
          file && styles.boxFilled,
          (error || tooBig) && styles.boxError,
          pressed && styles.pressed,
        ]}
      >
        <LinearGradient
          colors={file ? ['#5FD3A0', '#22B07D'] : gradients.violet}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.icon}
        >
          <Ionicons name={file ? 'document-text' : 'cloud-upload'} size={20} color={colors.white} />
        </LinearGradient>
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
            <Ionicons name="close-circle" size={22} color={colors.textMuted} />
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
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.lavenderBorder,
    backgroundColor: '#FBF9FF',
  },
  boxFilled: { borderStyle: 'solid', borderColor: colors.mintBorder, backgroundColor: colors.mint },
  boxError: { borderColor: colors.danger },
  pressed: { opacity: 0.75 },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  text: { flex: 1 },
  title: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text },
  hint: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
  error: { fontFamily: fonts.semibold, color: colors.danger, fontSize: fontSize.caption, marginTop: spacing.xs + 2 },
});