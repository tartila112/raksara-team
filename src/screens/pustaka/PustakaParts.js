// Potongan tampilan & bantuan yang dipakai berulang di layar Pustaka Materi. Pemilik: PJ-2.
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LIBRARY_TYPE_LABELS } from '../../services/pustaka';
import { colors, fontSize, radius, spacing } from '../../theme';

export const TYPE_ICONS = { video: 'play-circle-outline', audio: 'headset-outline', modul: 'document-text-outline' };

// Warna per jenis materi, mengikuti token theme (sama dengan nada Badge).
export const TYPE_TONES = {
  video: { tone: 'lavender', backgroundColor: colors.lavender, color: colors.primaryDark },
  audio: { tone: 'sky', backgroundColor: colors.sky, color: colors.skyText },
  modul: { tone: 'cream', backgroundColor: colors.cream, color: '#7A5A12' },
};

// 265 detik → '04:25'
export function formatClock(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

// 86.67 → '86,67'
export function formatPercent(value) {
  if (value === null || value === undefined) return '-';
  return Number(value).toLocaleString('id-ID', { maximumFractionDigits: 1 });
}

// Alert.alert tidak berfungsi di web (react-native-web), jadi konfirmasi memakai window.confirm di sana.
// Mengembalikan Promise<boolean>.
export function confirmAction({ title, message, confirmLabel = 'Hapus', destructive = true }) {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: 'Batal', style: 'cancel', onPress: () => resolve(false) },
        { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}

export function notify(title, message) {
  if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

// Tombol ikon kecil (naik/turun/ubah/hapus) di kartu kelola.
export function IconButton({ icon, label, onPress, disabled, danger }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.iconButton, (pressed || disabled) && styles.dimmed]}
    >
      <Ionicons name={icon} size={18} color={danger ? colors.danger : colors.primaryDark} />
    </Pressable>
  );
}

// Lingkaran ikon jenis materi.
export function TypeIcon({ type, size = 40 }) {
  const tone = TYPE_TONES[type] ?? TYPE_TONES.modul;
  return (
    <View style={[styles.typeIcon, { width: size, height: size, borderRadius: size / 2, backgroundColor: tone.backgroundColor }]}>
      <Ionicons name={TYPE_ICONS[type]} size={size * 0.48} color={tone.color} />
    </View>
  );
}

// Baris ringkas "▶ 3 Video · 🎧 2 Audio · 📄 1 Modul · ✎ 10 Soal". Jenis yang kosong disembunyikan.
export function ContentCounts({ typeCounts, questionCount, style }) {
  const parts = Object.entries(LIBRARY_TYPE_LABELS)
    .filter(([type]) => typeCounts?.[type])
    .map(([type, label]) => ({ key: type, icon: TYPE_ICONS[type], text: `${typeCounts[type]} ${label}` }));
  if (questionCount) parts.push({ key: 'soal', icon: 'create-outline', text: `${questionCount} Soal` });
  if (!parts.length) return <Text style={[styles.countsEmpty, style]}>Belum ada isi</Text>;

  return (
    <View style={[styles.counts, style]}>
      {parts.map((part) => (
        <View key={part.key} style={styles.countItem}>
          <Ionicons name={part.icon} size={13} color={colors.textMuted} />
          <Text style={styles.countText}>{part.text}</Text>
        </View>
      ))}
    </View>
  );
}

export const pustakaStyles = StyleSheet.create({
  eyebrow: { fontSize: fontSize.caption - 2, fontWeight: '700', color: colors.violet, letterSpacing: 0.3 },
  error: { color: colors.danger, fontSize: fontSize.caption, marginBottom: spacing.md },
  title: { fontSize: fontSize.heading + 2, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: fontSize.caption + 1, color: colors.textMuted, marginTop: spacing.sm, lineHeight: 19 },
  sectionTitle: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  gap: { marginBottom: spacing.sm + 2 },
  pressed: { opacity: 0.75 },
  spacer: { flex: 1, minHeight: spacing.lg },
});

const styles = StyleSheet.create({
  iconButton: { padding: spacing.xs + 2, borderRadius: radius.sm, backgroundColor: colors.surface },
  dimmed: { opacity: 0.5 },
  typeIcon: { alignItems: 'center', justifyContent: 'center' },
  counts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.md, rowGap: spacing.xs },
  countItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  countText: { fontSize: fontSize.caption, color: colors.textMuted },
  countsEmpty: { fontSize: fontSize.caption, color: colors.textMuted, fontStyle: 'italic' },
});
