// Berhasil Bergabung — Konfirmasi siswa sudah masuk kelas (langkah 2 dari 2).
// Pemilik: PJ-1.
// route.params: { classId }
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, InfoBox, LoadingView, Mascot, Screen, StepHeader } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { getClass } from '../../services/kelas';
import { colors, fonts, fontSize, radius, spacing } from '../../theme';
import { toneFor } from '../../theme/tones';

export default function BerhasilBergabungScreen({ navigation, route }) {
  const { classId } = route.params;
  const [kelas, setKelas] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0); // dinaikkan oleh tombol "Coba lagi"

  useEffect(() => {
    let active = true;
    getClass(classId)
      .then((data) => {
        if (!active) return;
        setKelas(data);
        setError(null);
      })
      .catch((loadError) => active && setError(loadError.message));
    return () => {
      active = false;
    };
  }, [classId, attempt]);

  const goToDashboard = () => navigation.reset({ index: 0, routes: [{ name: ROUTES.SISWA_TABS }] });

  if (!kelas && !error) return <LoadingView />;

  const tone = toneFor(kelas?.subject);

  return (
    <Screen>
      <StepHeader done />

      <View style={styles.hero}>
        <Mascot size={140} mood="celebrate" />
      </View>
      <Text style={styles.title}>Berhasil Bergabung!</Text>
      <Text style={styles.subtitle}>Kamu sudah menjadi anggota kelas. Materi dan tugas bisa dibuka dari Beranda.</Text>

      {kelas ? (
        <Card style={[styles.card, { borderColor: tone.border }]}>
          <View style={[styles.cardTop, { backgroundColor: tone.bg }]}>
            <Ionicons name="checkmark-circle" size={16} color={colors.successDark} />
            <Text style={styles.eyebrow}>Kelas berhasil ditambahkan</Text>
          </View>
          <View style={styles.cardBody}>
            <Text style={[styles.className, { color: tone.ink }]}>{kelas.name}</Text>
            <Text style={styles.meta}>{[kelas.subject, kelas.teacher?.full_name].filter(Boolean).join(' · ')}</Text>
            <View style={styles.codePill}>
              <Text style={styles.codeLabel}>Kode</Text>
              <Text style={styles.code}>{kelas.class_code}</Text>
            </View>
          </View>
        </Card>
      ) : (
        <View style={styles.errorBox}>
          <InfoBox tone="rose" message={`Kamu sudah bergabung, tetapi detail kelas gagal dimuat: ${error}`} style={styles.gap} />
          <Button title="Coba lagi" variant="secondary" onPress={() => setAttempt((value) => value + 1)} />
        </View>
      )}

      <InfoBox
        tone="mint"
        title="Apa berikutnya?"
        message="Buka Materi untuk mulai belajar atau Tugas untuk melihat pekerjaan dari guru."
      />

      <View style={styles.spacer} />

      <Button title="Masuk ke Beranda" icon="arrow-forward" onPress={goToDashboard} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center' },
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
  gap: { marginBottom: spacing.sm },
  card: { padding: 0, overflow: 'hidden', borderWidth: 1.5 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  eyebrow: { fontFamily: fonts.extrabold, fontSize: fontSize.caption, color: colors.successDark },
  cardBody: { padding: spacing.md },
  className: { fontFamily: fonts.black, fontSize: fontSize.title + 2 },
  meta: { fontFamily: fonts.semibold, fontSize: fontSize.caption + 1, color: colors.textMuted, marginTop: 2 },
  codePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md - 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
  },
  codeLabel: { fontFamily: fonts.bold, fontSize: fontSize.caption, color: colors.textMuted },
  code: { fontFamily: fonts.black, fontSize: fontSize.body, color: colors.primaryDark, letterSpacing: 1.5 },
  errorBox: { marginBottom: spacing.md },
  spacer: { flex: 1, minHeight: spacing.xl },
});