// Detail Penilaian — guru membuka jawaban siswa, lalu memberi nilai dan feedback.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// route.params: { submissionId } — dari Daftar Pengumpulan atau Dashboard Guru (Annisa).
import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppTextInput, Avatar, Button, Card, EmptyState, InfoBox, LoadingView, ProgressBar, Screen } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { KKM_PERCENT, scorePercent } from '../../services/progres';
import { fileNameFromPath, getSubmission, getSubmissionFileUrl, gradeSubmission, isLate, scoreLabel } from '../../services/tugas';
import { colors, fonts, fontSize, radius, shadow, spacing } from '../../theme';
import { InfoPills, formatScore, formatShortDateTime, tugasStyles } from './TugasParts';
import { playFeedback } from '../../lib/feedback';

export default function DetailPenilaianScreen({ navigation, route }) {
  const { submissionId } = route.params ?? {};
  const [submission, setSubmission] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0); // dinaikkan oleh tombol "Coba lagi"
  const [score, setScore] = useState('');
  const [feedback, setFeedback] = useState('');
  const [fieldError, setFieldError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // setState hanya di dalam .then supaya tidak memicu render berantai.
  useEffect(() => {
    let active = true;
    getSubmission(submissionId)
      .then((row) => {
        if (!active) return;
        setSubmission(row);
        setScore(row.score === null ? '' : String(Number(row.score)));
        setFeedback(row.feedback ?? '');
        setError(null);
      })
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [submissionId, attempt]);

  async function openFile() {
    try {
      const url = await getSubmissionFileUrl(submission);
      if (url) await Linking.openURL(url);
    } catch (e) {
      setError(`Berkas tidak bisa dibuka: ${e.message}`);
    }
  }

  async function handleSave() {
    const maxScore = Number(submission.assignment.max_score);
    const value = Number(score.replace(',', '.'));
    if (score.trim() === '' || Number.isNaN(value)) {
      setFieldError('Isi nilai berupa angka.');
      return;
    }
    if (value < 0 || value > maxScore) {
      setFieldError(`Nilai harus 0–${formatScore(maxScore)}.`);
      return;
    }
    setFieldError(null);
    setSaving(true);
    try {
      const updated = await gradeSubmission(submissionId, { score: value, feedback: feedback.trim() });
      playFeedback('simpan');
      setSubmission((current) => ({ ...current, ...updated }));
      setSaved(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  if (!submission && !error) return <LoadingView />;

  if (!submission) {
    return (
      <Screen edges={['bottom']}>
        <EmptyState title="Jawaban gagal dimuat" message={error} mood="sad" />
        <Button title="Coba lagi" variant="secondary" onPress={() => setAttempt((value) => value + 1)} />
      </Screen>
    );
  }

  const { assignment, student } = submission;
  const isLatihan = assignment.type === 'latihan';
  const late = isLate(submission, assignment);
  const graded = submission.score !== null;
  const numeric = Number(score.replace(',', '.'));
  const valid = score.trim() !== '' && !Number.isNaN(numeric);
  const percent = valid ? scorePercent(Math.min(Math.max(numeric, 0), Number(assignment.max_score)), assignment.max_score) : null;
  const passed = percent !== null && percent >= KKM_PERCENT;

  return (
    <Screen
      edges={['bottom']}
      footer={
        saved ? (
          <Button title="Kembali ke Daftar Pengumpulan" icon="arrow-back" variant="secondary" onPress={navigation.goBack} />
        ) : (
          <Button title={graded ? 'Perbarui Nilai' : 'Simpan Nilai'} icon="checkmark" onPress={handleSave} loading={saving} />
        )
      }
    >
      <Card style={styles.studentCard}>
        <View style={styles.student}>
          <Avatar name={student?.full_name} size={48} />
          <View style={styles.studentText}>
            <Text style={styles.name} numberOfLines={1}>
              {student?.full_name}
            </Text>
            <Text style={styles.meta}>{student?.nis ? `NIS ${student.nis}` : 'Siswa'}</Text>
          </View>
        </View>
        <View style={styles.divider} />
        <Text style={tugasStyles.eyebrow}>{isLatihan ? 'LATIHAN' : 'TUGAS'}</Text>
        <Text style={styles.title}>{assignment.title}</Text>
      </Card>

      <InfoPills
        items={[
          { label: formatShortDateTime(submission.submitted_at), tone: 'sky', icon: 'paper-plane-outline' },
          late
            ? { label: 'Terlambat', tone: 'rose', icon: 'alarm-outline' }
            : graded
              ? { label: 'Sudah dinilai', tone: 'mint', icon: 'checkmark' }
              : { label: 'Perlu dinilai', tone: 'cream', icon: 'time-outline' },
        ]}
      />

      {isLatihan ? (
        <>
          <InfoBox
            tone="lavender"
            icon="sparkles"
            title={`Nilai otomatis: ${formatScore(submission.score)} / ${formatScore(assignment.max_score)}`}
            message="Latihan dinilai otomatis dari kunci jawaban. Kamu tetap bisa mengubah nilai dan menambah feedback."
            style={tugasStyles.gap}
          />
          <Button
            title="Lihat Jawaban & Pembahasan"
            icon="eye-outline"
            variant="secondary"
            onPress={() => navigation.navigate(ROUTES.HASIL_LATIHAN, { assignmentId: assignment.id, submissionId })}
            style={styles.gapLarge}
          />
        </>
      ) : (
        <Pressable
          onPress={openFile}
          disabled={!submission.file_url}
          accessibilityRole="button"
          style={({ pressed }) => [styles.file, pressed && styles.pressed]}
        >
          <View style={styles.fileIcon}>
            <Ionicons name="document-text" size={20} color={colors.primary} />
          </View>
          <View style={styles.fileText}>
            <Text style={tugasStyles.eyebrow}>BERKAS JAWABAN</Text>
            <Text style={styles.fileName} numberOfLines={1}>
              {fileNameFromPath(submission.file_url) ?? 'Tidak ada berkas'}
            </Text>
          </View>
          {submission.file_url ? (
            <View style={styles.fileOpen}>
              <Ionicons name="open-outline" size={16} color={colors.primary} />
            </View>
          ) : null}
        </Pressable>
      )}

      <Card>
        <View style={styles.sectionRow}>
          <View style={styles.sectionIcon}>
            <Ionicons name="star" size={14} color={colors.primary} />
          </View>
          <Text style={styles.sectionTitle}>Penilaian</Text>
        </View>

        <AppTextInput
          label={`Nilai (maks. ${formatScore(assignment.max_score)})`}
          icon="create-outline"
          placeholder="0"
          value={score}
          onChangeText={(text) => {
            setScore(text);
            setSaved(false);
            setFieldError(null);
          }}
          keyboardType="decimal-pad"
          error={fieldError}
        />
        {percent !== null && !fieldError ? (
          <View style={[styles.preview, passed ? styles.previewPass : styles.previewLow]}>
            <View style={styles.previewTop}>
              <Text style={[styles.previewLabel, passed ? styles.previewTextPass : styles.previewTextLow]}>
                {scoreLabel(percent)}
              </Text>
              <Text style={styles.previewKkm}>{passed ? `Lulus KKM ${KKM_PERCENT}` : `Di bawah KKM ${KKM_PERCENT}`}</Text>
            </View>
            <ProgressBar value={percent / 100} height={6} />
          </View>
        ) : null}

        <AppTextInput
          label="Feedback untuk siswa"
          placeholder="Tulis apa yang sudah baik dan apa yang perlu diperbaiki"
          value={feedback}
          onChangeText={(text) => {
            setFeedback(text);
            setSaved(false);
          }}
          multiline
          textAlignVertical="top"
          style={styles.last}
        />
      </Card>

      {error ? <InfoBox tone="rose" message={error} style={tugasStyles.gap} /> : null}
      {saved ? (
        <InfoBox
          tone="mint"
          icon="checkmark-circle"
          title="Nilai tersimpan"
          message="Siswa sudah bisa melihat nilai dan feedback di aplikasinya."
          style={tugasStyles.gap}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.75 },
  last: { marginBottom: 0 },
  gapLarge: { marginBottom: spacing.md },

  studentCard: { marginBottom: spacing.sm + 2 },
  student: { flexDirection: 'row', alignItems: 'center' },
  studentText: { flex: 1, marginLeft: spacing.md },
  name: { fontFamily: fonts.black, fontSize: fontSize.subtitle + 1, color: colors.text },
  meta: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 1 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.md },
  title: { fontFamily: fonts.extrabold, fontSize: fontSize.body + 2, color: colors.text, marginTop: 2 },

  file: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#F1ECFB',
    backgroundColor: colors.white,
    marginBottom: spacing.md,
    ...shadow.soft,
  },
  fileIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  fileText: { flex: 1 },
  fileName: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text, marginTop: 2 },
  fileOpen: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },

  sectionRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  sectionIcon: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  sectionTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.body + 1, color: colors.text },

  preview: { borderRadius: radius.md, padding: spacing.sm + 4, marginTop: -spacing.xs, marginBottom: spacing.md },
  previewPass: { backgroundColor: colors.mint },
  previewLow: { backgroundColor: colors.rose },
  previewTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  previewLabel: { fontFamily: fonts.black, fontSize: fontSize.body },
  previewTextPass: { color: colors.successDark },
  previewTextLow: { color: colors.danger },
  previewKkm: { fontFamily: fonts.bold, fontSize: fontSize.caption, color: colors.textMuted },
});