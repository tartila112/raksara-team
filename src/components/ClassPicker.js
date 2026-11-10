// Pemilih kelas untuk layar guru (Presensi, Jadwal, Materi, Tugas, Rekap). Pemilik: PJ-1.
// Satu kelas: tampil sebagai kartu kecil. Lebih dari satu: dropdown.
// classes: [{ id, name, subject }]. classId: id terpilih. onChange(id).
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, fontSize, radius, spacing } from '../theme';
import { toneFor } from '../theme/tones';
import SelectInput from './SelectInput';

export function classLabel(kelas) {
  return kelas ? `${kelas.name} · ${kelas.subject}` : '';
}

export default function ClassPicker({ classes, classId, onChange, label = 'Kelas', style }) {
  const current = classes.find((kelas) => kelas.id === classId);

  if (classes.length > 1) {
    return (
      <SelectInput
        label={label}
        value={classLabel(current)}
        options={classes.map(classLabel)}
        onChange={(value) => {
          const kelas = classes.find((item) => classLabel(item) === value);
          if (kelas && kelas.id !== classId) onChange(kelas.id);
        }}
        style={style}
      />
    );
  }

  const tone = toneFor(current?.subject);
  return (
    <View style={[styles.single, { backgroundColor: tone.bg, borderColor: tone.border }, style]}>
      <View style={styles.icon}>
        <Ionicons name="school" size={16} color={tone.ink} />
      </View>
      <View style={styles.text}>
        <Text style={[styles.name, { color: tone.ink }]} numberOfLines={1}>
          {current?.name}
        </Text>
        <Text style={styles.subject} numberOfLines={1}>
          {current?.subject}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  single: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm + 2,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    marginBottom: spacing.md,
  },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, marginLeft: spacing.sm + 2 },
  name: { fontFamily: fonts.extrabold, fontSize: fontSize.body },
  subject: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted },
});