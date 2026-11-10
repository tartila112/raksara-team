// Detail Nilai Tugas — nilai akhir dan feedback guru untuk satu tugas siswa.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// route.params: { assignmentId, submissionId? } — dari Daftar Tugas, Detail Tugas, atau Progres (Annisa).
import { useCallback, useState } from 'react';
import { Linking, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Button, Card, EmptyState, InfoBox, LoadingView, Mascot, ProgressRing, Screen, StepHeader } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { KKM_PERCENT, scorePercent } from '../../services/progres';
import { getAssignmentDetail, getSubmissionFileUrl, scoreLabel } from '../../services/tugas';
import { colors, fonts, fontSize, spacing } from '../../theme';
import { AccentCard, AssignmentHeaderCard, InfoPills, STATUS_META, formatScore, formatShortDateTime } from './TugasParts';

export default function DetailNilaiTugasScreen({ navigation, route }) {
  const { assignmentId } = route.params ?? {};
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setDetail(await getAssignmentDetail(assignmentId));
      setError(null);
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

  if (!detail) {
    return (
      <Screen>
        <StepHeader />
        <EmptyState title="Nilai gagal dimuat" message={error} mood="sad" />
        <Button title="Coba lagi" variant="secondary" onPress={load} />
      </Screen>
    );
  }

  const submission = detail.submission;
  const graded = detail.status === 'dinilai';
  const percent = graded ? scorePercent(submission.score, detail.assignment.max_score) : null;
  const passed = percent !== null && percent >= KKM_PERCENT;

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <StepHeader step="Nilai" />
      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      <AssignmentHeaderCard assignment={detail.assignment} number={detail.number} />
      <InfoPills
        items={[
          {
            label: submission ? formatShortDateTime(submission.submitted_at) : 'Belum dikumpulkan',
            tone: 'sky',
            icon: 'paper-plane-outline',
          },
          {
            label: `${STATUS_META[detail.status].label}${detail.late ? ' · terlambat' : ''}`,
            tone: graded ? 'mint' : 'lavender',
            icon: STATUS_META[detail.status].icon,
          },
        ]}
      />

      {graded ? (
        <>
          <Card style={[styles.scoreCard, passed ? styles.scorePass : styles.scoreLow]}>
            <ProgressRing value={(percent ?? 0) / 100} size={104} stroke={11}>
              <Text style={styles.score}>{formatScore(submission.score)}</Text>
              <Text style={styles.scoreMax}>dari {formatScore(detail.assignment.max_score)}</Text>
            </ProgressRing>
            <View style={styles.scoreInfo}>
              <Text style={styles.scoreEyebrow}>NILAI AKHIR</Text>
              <Text style={styles.scoreLabel}>{scoreLabel(percent)}</Text>
              <Text style={styles.scoreHint}>
                {passed ? 'Di atas KKM. Pertahankan!' : `Di bawah KKM ${KKM_PERCENT}. Pelajari lagi materinya ya.`}
              </Text>
            </View>
          </Card>

          <AccentCard eyebrow="FEEDBACK DARI GURU" tone="rose">
            {submission.feedback || 'Guru tidak menuliskan feedback untuk tugas ini.'}
          </AccentCard>
        </>
      ) : (
        <Card style={styles.pendingCard}>
          <Mascot size={90} mood="think" />
          <Text style={styles.pendingTitle}>Nilai belum tersedia</Text>
          <Text style={styles.pendingText}>
            {submission ? 'Guru sedang memeriksa jawabanmu. Nilai muncul setelah selesai dinilai.' : 'Kamu belum mengumpulkan tugas ini.'}
          </Text>
        </Card>
      )}

      <Button
        title="Kembali ke Progres"
        icon="arrow-forward"
        onPress={() => navigation.navigate(ROUTES.SISWA_TABS, { screen: ROUTES.PROGRES })}
        style={styles.gapSmall}
      />
      {submission?.file_url ? (
        <Button title="Lihat berkas jawabanku" variant="secondary" onPress={() => openFile(submission)} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },
  gapSmall: { marginBottom: spacing.sm + 2 },

  scoreCard: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, overflow: 'hidden' },
  scorePass: { borderColor: colors.mintBorder },
  scoreLow: { borderColor: colors.roseBorder },
  score: { fontFamily: fonts.black, fontSize: fontSize.heading, color: colors.text },
  scoreMax: { fontFamily: fonts.semibold, fontSize: 10.5, color: colors.textMuted, marginTop: -4 },
  scoreInfo: { flex: 1, marginLeft: spacing.md },
  scoreEyebrow: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, color: colors.primary, letterSpacing: 0.3 },
  scoreLabel: { fontFamily: fonts.black, fontSize: fontSize.title, color: colors.text, marginTop: 2 },
  scoreHint: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2, lineHeight: 17 },

  pendingCard: { alignItems: 'center', paddingVertical: spacing.lg },
  pendingTitle: { fontFamily: fonts.black, fontSize: fontSize.subtitle + 1, color: colors.text, marginTop: spacing.sm },
  pendingText: {
    fontFamily: fonts.regular,
    fontSize: fontSize.caption + 1,
    color: colors.textMuted,
    marginTop: spacing.xs,
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: spacing.md,
  },
});