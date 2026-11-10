// Potongan tampilan & bantuan yang dipakai berulang di layar Pustaka Materi.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LIBRARY_TYPE_LABELS } from '../../services/pustaka';
import { colors, fonts, fontSize, radius, spacing } from '../../theme';

export const TYPE_ICONS = { video: 'play-circle', audio: 'headset', modul: 'document-text' };

// Warna per jenis materi, mengikuti token theme (sama dengan nada Badge).
export const TYPE_TONES = {
  video: { tone: 'lavender', backgroundColor: colors.lavender, color: colors.primaryDark },
  audio: { tone: 'sky', backgroundColor: colors.sky, color: colors.skyText },
  modul: { tone: 'cream', backgroundColor: colors.cream, color: colors.creamText },
};

// 265 detik → '04:25'
export function formatClock(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

// 86.67 → '86,7'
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

// Tombol ikon bulat kecil (naik/turun/ubah/hapus) di kartu kelola.
export function IconButton({ icon, label, onPress, disabled, danger }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.iconButton, danger && styles.iconDanger, (pressed || disabled) && styles.dimmed]}
    >
      <Ionicons name={icon} size={16} color={danger ? colors.danger : colors.primaryDark} />
    </Pressable>
  );
}

// Kotak ikon jenis materi (sudut membulat).
export function TypeIcon({ type, size = 42 }) {
  const tone = TYPE_TONES[type] ?? TYPE_TONES.modul;
  return (
    <View style={[styles.typeIcon, { width: size, height: size, borderRadius: size * 0.34, backgroundColor: tone.backgroundColor }]}>
      <Ionicons name={TYPE_ICONS[type] ?? TYPE_ICONS.modul} size={size * 0.5} color={tone.color} />
    </View>
  );
}

// Pil ringkas jumlah isi topik: Video, Audio, Modul, Soal. Jenis yang kosong disembunyikan.
export function ContentCounts({ typeCounts, questionCount, style }) {
  const parts = Object.entries(LIBRARY_TYPE_LABELS)
    .filter(([type]) => typeCounts?.[type])
    .map(([type, label]) => ({ key: type, icon: TYPE_ICONS[type], text: `${typeCounts[type]} ${label}`, tone: TYPE_TONES[type] }));
  if (questionCount) {
    parts.push({
      key: 'soal',
      icon: 'list',
      text: `${questionCount} Soal`,
      tone: { backgroundColor: colors.peach, color: '#B4541B' },
    });
  }
  if (!parts.length) return <Text style={[styles.countsEmpty, style]}>Belum ada isi</Text>;

  return (
    <View style={[styles.counts, style]}>
      {parts.map((part) => (
        <View key={part.key} style={[styles.countItem, { backgroundColor: part.tone.backgroundColor }]}>
          <Ionicons name={part.icon} size={12} color={part.tone.color} />
          <Text style={[styles.countText, { color: part.tone.color }]}>{part.text}</Text>
        </View>
      ))}
    </View>
  );
}

export const pustakaStyles = StyleSheet.create({
  eyebrow: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, color: colors.primary, letterSpacing: 0.3 },
  error: { fontFamily: fonts.semibold, color: colors.danger, fontSize: fontSize.caption, marginBottom: spacing.md },
  title: { fontFamily: fonts.black, fontSize: fontSize.heading + 2, color: colors.text },
  subtitle: { fontFamily: fonts.semibold, fontSize: fontSize.caption + 1, color: colors.textMuted, marginTop: spacing.xs, lineHeight: 19 },
  sectionTitle: { fontFamily: fonts.black, fontSize: fontSize.subtitle + 1, color: colors.text, marginBottom: spacing.sm },
  gap: { marginBottom: spacing.sm + 2 },
  pressed: { opacity: 0.75 },
  spacer: { flex: 1, minHeight: spacing.lg },
});

const styles = StyleSheet.create({
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconDanger: { backgroundColor: colors.rose },
  dimmed: { opacity: 0.45 },
  typeIcon: { alignItems: 'center', justifyContent: 'center' },
  counts: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2 },
  countItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  countText: { fontFamily: fonts.bold, fontSize: fontSize.caption - 1 },
  countsEmpty: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted },
});