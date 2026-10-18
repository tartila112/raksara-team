// Buat Kelas — Guru membuat kelas baru (langkah 1 dari 2).
// Pemilik: PJ-1. Tampil otomatis setelah login jika guru belum punya kelas;
// bisa juga dibuka dari Kelola Kelas: navigation.navigate(ROUTES.BUAT_KELAS).
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppTextInput, Button, InfoBox, Screen, SelectInput, StepHeader } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { createClass } from '../../services/kelas';
import { colors, fontSize, spacing } from '../../theme';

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
      <Text style={styles.title}>Buat Kelas Pertama</Text>
      <Text style={styles.subtitle}>Buat kelas agar materi, tugas, presensi, dan progres siswa tersusun rapi.</Text>

      <AppTextInput
        label="Nama kelas"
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
        hint="Contoh: Sistem Operasi atau Informatika."
        error={errors.subject}
      />
      <SelectInput
        label="Tahun ajaran"
        value={academicYear}
        options={years.options}
        onChange={setAcademicYear}
        hint="Bisa diubah nanti dari pengaturan kelas."
      />

      <InfoBox
        title="Kode kelas dibuat otomatis"
        message="Setelah kelas dibuat, bagikan kode uniknya ke siswa agar mereka bisa bergabung."
      />

      <View style={styles.spacer} />

      {errors.form ? <Text style={styles.formError}>{errors.form}</Text> : null}
      <Button title="Buat Kelas" onPress={handleCreate} loading={submitting} style={styles.gap} />
      <Button
        title="Sudah punya kelas? Lanjut ke Dashboard"
        variant="secondary"
        onPress={() => navigation.reset({ index: 0, routes: [{ name: ROUTES.GURU_TABS }] })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: fontSize.heading + 2, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: fontSize.body, color: colors.textMuted, lineHeight: 20, marginTop: spacing.sm, marginBottom: spacing.lg },
  spacer: { flex: 1, minHeight: spacing.xl },
  formError: { color: colors.danger, fontSize: fontSize.caption, textAlign: 'center', marginBottom: spacing.md },
  gap: { marginBottom: spacing.sm },
});
