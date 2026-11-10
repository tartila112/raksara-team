// Detail Nilai Tugas — nilai akhir dan feedback guru untuk satu tugas siswa.
// Pemilik: PJ-2.
// route.params: { assignmentId, submissionId? } — dari Daftar Tugas, Detail Tugas, atau Progres (Annisa).
import { useCallback, useState } from 'react';
import { Linking, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Button, LoadingView, Screen, StepHeader } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { scorePercent } from '../../services/progres';
import { getAssignmentDetail, getSubmissionFileUrl, scoreLabel } from '../../services/tugas';
import { colors, fontSize, radius, spacing } from '../../theme';
import {
  AccentCard,
  AssignmentHeaderCard,
  InfoPills,
  STATUS_META,
  ScreenTitle,
  formatScore,
  formatShortDateTime,
  tugasStyles,
} from './TugasParts';

export default function DetailNilaiTugasScreen({ navigation, route }) {
  const { assignmentId } = route.params ?? {};
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setDetail(await getAssignmentDetail(assignmentId));
    } catch (e) {
      setError(e.message);
    }
  }, [assignmentId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function handleRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function openFile(submission) {
    try {
      const url = await getSubmissionFileUrl(submission);
      if (url) await Linking.openURL(url);
    } catch (e) {
      setError(`Berkas tidak bisa dibuka: ${e.message}`);
    }
  }

  if (!detail && !error) return <LoadingView />;

  const submission = detail?.submission;
  const graded = detail?.status === 'dinilai';
  const percent = graded ? scorePercent(submission.score, detail.assignment.max_score) : null;

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <StepHeader />
      <ScreenTitle>Detail Nilai Tugas</ScreenTitle>
      {error ? <Text style={tugasStyles.error}>{error}</Text> : null}

      {detail ? (
        <>
          <AssignmentHeaderCard assignment={detail.assignment} number={detail.number} />
          <InfoPills
            items={[
              {
                label: submission ? `Dikumpulkan · ${formatShortDateTime(submission.submitted_at)}` : 'Belum dikumpulkan',
                tone: 'sky',
              },
              {
                label: `${STATUS_META[detail.status].label}${detail.late ? ' · terlambat' : ''}`,
                tone: graded ? 'mint' : 'lavender',
              },
            ]}
          />

          {graded ? (
            <>
              <View style={styles.scoreCard}>
                <Text style={styles.scoreEyebrow}>NILAI AKHIR</Text>
                <View style={styles.scoreRow}>
                  <Text style={styles.score}>{formatScore(submission.score)}</Text>
                  <Text style={styles.scoreMax}>/ {formatScore(detail.assignment.max_score)}</Text>
                </View>
                <Text style={styles.scoreLabel}>{scoreLabel(percent)}</Text>
              </View>

              <AccentCard eyebrow="FEEDBACK DARI GURU" tone="rose">
                {submission.feedback || 'Guru tidak menuliskan feedback untuk tugas ini.'}
              </AccentCard>
            </>
          ) : (
            <>
              <View style={styles.pendingCard}>
                <Text style={tugasStyles.eyebrow}>HASIL PENILAIAN</Text>
                <Text style={styles.pendingTitle}>Belum tersedia</Text>
                <Text style={styles.pendingText}>Nilai muncul setelah guru selesai memeriksa.</Text>
              </View>
              <View style={styles.skyCard}>
                <Text style={[tugasStyles.eyebrow, styles.skyEyebrow]}>STATUS PENILAIAN</Text>
                <Text style={styles.skyText}>
                  {submission ? 'Guru sedang memeriksa jawabanmu.' : 'Kamu belum mengumpulkan tugas ini.'}
                </Text>
              </View>
            </>
          )}

          <Button
            title="Kembali ke Progres →"
            onPress={() => navigation.navigate(ROUTES.SISWA_TABS, { screen: ROUTES.PROGRES })}
            style={styles.gap}
          />
          {submission?.file_url ? (
            <Button title="Lihat berkas jawabanku" variant="secondary" onPress={() => openFile(submission)} />
          ) : null}
        </>
      ) : (
        <Button title="Coba lagi" variant="outline" onPress={load} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scoreCard: {
    backgroundColor: colors.mint,
    borderRadius: radius.lg,
    padding: spacing.md + 4,
    marginBottom: spacing.md,
  },
  scoreEyebrow: { fontSize: fontSize.caption - 2, fontWeight: '700', color: colors.successDark },
  scoreRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: spacing.sm },
  score: { fontSize: 38, fontWeight: '700', color: colors.text, marginRight: spacing.lg },
  scoreMax: { fontSize: fontSize.body, color: colors.successDark },
  scoreLabel: { fontSize: fontSize.caption, fontWeight: '700', color: colors.successDark, marginTop: spacing.xs },

  pendingCard: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    padding: spacing.md + 4,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  pendingTitle: { fontSize: fontSize.subtitle + 2, fontWeight: '700', color: colors.text, marginTop: spacing.md },
  pendingText: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: spacing.xs },
  skyCard: { backgroundColor: colors.sky, borderRadius: radius.lg, padding: spacing.md + 4, marginBottom: spacing.md },
  skyEyebrow: { color: colors.skyText },
  skyText: { fontSize: fontSize.body, color: colors.skyText, marginTop: spacing.sm },
  gap: { marginBottom: spacing.sm + 2 },
});
