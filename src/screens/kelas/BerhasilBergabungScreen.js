// Berhasil Bergabung — Konfirmasi siswa sudah masuk kelas (langkah 2 dari 2).
// Pemilik: PJ-1.
// route.params: { classId }
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, InfoBox, LoadingView, Screen, StepHeader } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { getClass } from '../../services/kelas';
import { colors, fontSize, radius, spacing } from '../../theme';

export default function BerhasilBergabungScreen({ navigation, route }) {
  const { classId } = route.params;
  const [kelas, setKelas] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setError(null);
    getClass(classId)
      .then(setKelas)
      .catch((loadError) => setError(loadError.message));
  }, [classId]);

  useEffect(load, [load]);

  const goToDashboard = () => navigation.reset({ index: 0, routes: [{ name: ROUTES.SISWA_TABS }] });

  if (!kelas && !error) return <LoadingView />;

  return (
    <Screen>
      <StepHeader done />
      <Text style={styles.title}>Berhasil Bergabung!</Text>
      <Text style={styles.subtitle}>
        Kamu sudah menjadi anggota kelas. Materi dan tugas akan tersedia dari dashboard siswa.
      </Text>

      {kelas ? (
        <View style={styles.card}>
          <View style={styles.band} />
          <View style={styles.cardBody}>
            <Text style={styles.eyebrow}>✓ KELAS BERHASIL DITAMBAHKAN</Text>
            <Text style={styles.className}>{kelas.name}</Text>
            <Text style={styles.meta}>
              {[kelas.subject, kelas.teacher?.full_name].filter(Boolean).join(' · ')}
            </Text>
            <Text style={styles.code}>Kode kelas: {kelas.class_code}</Text>
          </View>
        </View>
      ) : (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>Kamu sudah bergabung, tetapi detail kelas gagal dimuat: {error}</Text>
          <Button title="Coba lagi" variant="outline" onPress={load} />
        </View>
      )}

      <InfoBox
        title="Apa berikutnya?"
        message="Buka Materi untuk mulai belajar atau Tugas untuk melihat pekerjaan yang diberikan guru."
      />

      <View style={styles.spacer} />

      <Button title="Masuk ke Dashboard Siswa" onPress={goToDashboard} style={styles.pill} />
      <Text style={styles.footnote}>Kelas yang diikuti akan muncul pada akunmu.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: fontSize.heading + 2, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: fontSize.body, color: colors.textMuted, lineHeight: 20, marginTop: spacing.sm, marginBottom: spacing.lg },
  card: {
    backgroundColor: colors.mint,
    borderWidth: 1,
    borderColor: colors.mintBorder,
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  band: { height: 10, backgroundColor: colors.mintBorder },
  cardBody: { padding: spacing.md, paddingBottom: spacing.lg },
  eyebrow: { fontSize: fontSize.caption - 1, fontWeight: '700', color: colors.successDark },
  className: { fontSize: fontSize.title + 2, fontWeight: '700', color: colors.text, marginTop: spacing.md },
  meta: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs },
  code: { fontSize: fontSize.caption, fontWeight: '700', color: colors.primaryDark, marginTop: spacing.lg },
  errorBox: { marginBottom: spacing.lg },
  errorText: { color: colors.danger, fontSize: fontSize.caption, marginBottom: spacing.sm },
  spacer: { flex: 1, minHeight: spacing.xl },
  pill: { borderRadius: radius.pill },
  footnote: { fontSize: fontSize.caption - 1, color: colors.textMuted, marginTop: spacing.md },
});
