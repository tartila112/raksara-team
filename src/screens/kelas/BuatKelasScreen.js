// Buat Kelas — Guru membuat kelas baru (langkah 1 dari 2).
// Pemilik: PJ-1. Tampil otomatis setelah login jika guru belum punya kelas;
// bisa juga dibuka dari Kelola Kelas: navigation.navigate(ROUTES.BUAT_KELAS).
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppTextInput, Button, Card, InfoBox, RoleArt, Screen, SelectInput, StepHeader } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { createClass } from '../../services/kelas';
import { colors, fonts, fontSize, spacing } from '../../theme';

const SUBJECTS = [
  'Informatika',
  'Sistem Operasi',
  'Komputer dan Jaringan Dasar',
  'Pemrograman Dasar',
  'Pemrograman Web',
  'Basis Data',
  'Desain Grafis',
  'Matematika',
  'Bahasa Indonesia',
  'Bahasa Inggris',
];

// Semester ganjil Juli–Desember, genap Januari–Juni.
function academicYears(now = new Date()) {
  const start = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  const current = `${start}/${start + 1}`;
  const next = `${start + 1}/${start + 2}`;
  return {
    options: [`${current} · Ganjil`, `${current} · Genap`, `${next} · Ganjil`],
    defaultValue: `${current} · ${now.getMonth() >= 6 ? 'Ganjil' : 'Genap'}`,
  };
}

export default function BuatKelasScreen({ navigation }) {
  const years = useMemo(() => academicYears(), []);
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [academicYear, setAcademicYear] = useState(years.defaultValue);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  async function handleCreate() {
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = 'Isi nama kelas.';
    if (!subject) nextErrors.subject = 'Pilih mata pelajaran.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    try {
      const kelas = await createClass({ name, subject, academicYear });
      navigation.navigate(ROUTES.KELAS_BERHASIL_DIBUAT, { kelas });
    } catch (error) {
      setErrors({ form: error.message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <StepHeader step="Langkah 1 / 2" />

      <View style={styles.hero}>
        <RoleArt variant="guru" size={88} />
      </View>
      <Text style={styles.title}>Buat Kelas</Text>
      <Text style={styles.subtitle}>Buat kelas agar materi, tugas, presensi, dan progres siswa tersusun rapi.</Text>

      <Card>
        <AppTextInput
          label="Nama kelas"
          icon="school-outline"
          placeholder="Contoh: XI RPL-1"
          value={name}
          onChangeText={setName}
          hint="Gunakan nama yang mudah dikenali siswa."
          error={errors.name}
        />
        <SelectInput
          label="Mata pelajaran"
          placeholder="Pilih mata pelajaran"
          value={subject}
          options={SUBJECTS}
          onChange={setSubject}
          error={errors.subject}
        />
        <SelectInput label="Tahun ajaran" value={academicYear} options={years.options} onChange={setAcademicYear} />
      </Card>

      <InfoBox
        tone="peach"
        title="Kode kelas dibuat otomatis"
        message="Setelah kelas dibuat, bagikan kode uniknya ke siswa agar mereka bisa bergabung."
      />

      <View style={styles.spacer} />

      {errors.form ? <InfoBox tone="rose" message={errors.form} style={styles.gap} /> : null}
      <Button title="Buat Kelas" icon="arrow-forward" onPress={handleCreate} loading={submitting} style={styles.gap} />
      <Button
        title="Lewati, ke Beranda"
        variant="secondary"
        onPress={() => navigation.reset({ index: 0, routes: [{ name: ROUTES.GURU_TABS }] })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', marginBottom: spacing.md },
  title: { fontFamily: fonts.black, fontSize: fontSize.heading + 2, color: colors.text, textAlign: 'center' },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
    color: colors.textMuted,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  spacer: { flex: 1, minHeight: spacing.xl },
  gap: { marginBottom: spacing.sm },
});