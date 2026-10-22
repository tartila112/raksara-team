// Detail Penilaian — guru membuka jawaban siswa, lalu memberi nilai dan feedback.
// Pemilik: PJ-2.
// route.params: { submissionId } — dari Daftar Pengumpulan atau Dashboard Guru (Annisa).
import { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppTextInput, Button, InfoBox, LoadingView, Screen } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { scorePercent } from '../../services/progres';
import { fileNameFromPath, getSubmission, getSubmissionFileUrl, gradeSubmission, isLate, scoreLabel } from '../../services/tugas';
import { colors, fontSize, radius, spacing } from '../../theme';
import { InfoPills, formatScore, formatShortDateTime, tugasStyles } from './TugasParts';

export default function DetailPenilaianScreen({ navigation, route }) {
  const { submissionId } = route.params ?? {};
  const [submission, setSubmission] = useState(null);
  const [error, setError] = useState(null);
  const [score, setScore] = useState('');
  const [feedback, setFeedback] = useState('');
  const [fieldError, setFieldError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const row = await getSubmission(submissionId);
      setSubmission(row);
      setScore(row.score === null ? '' : String(Number(row.score)));
      setFeedback(row.feedback ?? '');
    } catch (e) {
      setError(e.message);
    }
  }, [submissionId]);

  useEffect(() => {
    load();
  }, [load]);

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
        <Text style={tugasStyles.error}>{error}</Text>
        <Button title="Coba lagi" variant="outline" onPress={load} />
      </Screen>
    );
  }

  const { assignment, student } = submission;
  const isLatihan = assignment.type === 'latihan';
  const late = isLate(submission, assignment);
  const numeric = Number(score.replace(',', '.'));
  const preview = score.trim() && !Number.isNaN(numeric) ? scoreLabel(scorePercent(numeric, assignment.max_score)) : null;

  return (
    <Screen edges={['bottom']}>
      <View style={styles.student}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{student?.full_name?.[0]?.toUpperCase() ?? '?'}</Text>
        </View>
        <View style={styles.studentText}>
          <Text style={styles.name}>{student?.full_name}</Text>
          <Text style={styles.meta}>{student?.nis ? `NIS ${student.nis}` : 'Siswa'}</Text>
        </View>
      </View>

      <Text style={tugasStyles.eyebrow}>{isLatihan ? 'LATIHAN' : 'TUGAS'}</Text>
      <Text style={styles.title}>{assignment.title}</Text>

      <InfoPills
        items={[
          { label: `Dikumpulkan · ${formatShortDateTime(submission.submitted_at)}`, tone: 'sky' },
          late
            ? { label: 'Terlambat', tone: 'rose' }
            : { label: submission.score === null ? 'Perlu dinilai' : 'Sudah dinilai', tone: submission.score === null ? 'cream' : 'mint' },
        ]}
      />

      {isLatihan ? (
        <>
          <InfoBox
            tone="lavender"
            title={`Nilai otomatis: ${formatScore(submission.score)} / ${formatScore(assignment.max_score)}`}
            message="Latihan dinilai otomatis dari kunci jawaban. Kamu tetap bisa mengubah nilai dan menambah feedback."
            style={tugasStyles.gap}
          />
          <Button
            title="Lihat Jawaban & Pembahasan"
            variant="secondary"
            onPress={() => navigation.navigate(ROUTES.HASIL_LATIHAN, { assignmentId: assignment.id, submissionId })}
            style={tugasStyles.gap}
          />
        </>
      ) : (
        <Pressable onPress={openFile} accessibilityRole="button" style={({ pressed }) => [styles.file, pressed && styles.pressed]}>
          <View style={styles.fileIcon}>
            <Ionicons name="document-text-outline" size={20} color={colors.violet} />
          </View>
          <View style={styles.fileText}>
            <Text style={tugasStyles.eyebrow}>BERKAS JAWABAN</Text>
            <Text style={styles.fileName} numberOfLines={1}>
              {fileNameFromPath(submission.file_url) ?? 'Tidak ada berkas'}
            </Text>
          </View>
          <Ionicons name="open-outline" size={18} color={colors.textMuted} />
        </Pressable>
      )}

      <AppTextInput
        label={`Nilai (maks. ${formatScore(assignment.max_score)})`}
        placeholder="0"
        value={score}
        onChangeText={(text) => {
          setScore(text);
          setSaved(false);
        }}
        keyboardType="decimal-pad"
        hint={preview ?? undefined}
        error={fieldError}
      />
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
      />

      {error ? <Text style={tugasStyles.error}>{error}</Text> : null}
      {saved ? (
        <InfoBox tone="mint" title="Nilai tersimpan" message="Siswa sudah bisa melihat nilai dan feedback di aplikasinya." style={tugasStyles.gap} />
      ) : null}

      <Button title={submission.score === null ? 'Simpan Nilai' : 'Perbarui Nilai'} onPress={handleSave} loading={saving} style={styles.gap} />
      {saved ? <Button title="Kembali ke Daftar Pengumpulan" variant="outline" onPress={navigation.goBack} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  student: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.primaryDark },
  studentText: { flex: 1 },
  name: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.caption, color: colors.textMuted },
  title: { fontSize: fontSize.title, fontWeight: '700', color: colors.text, marginTop: spacing.xs, marginBottom: spacing.md },
  file: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    backgroundColor: colors.primarySoft,
    marginBottom: spacing.lg,
  },
  pressed: { opacity: 0.7 },
  fileIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  fileText: { flex: 1 },
  fileName: { fontSize: fontSize.body, fontWeight: '700', color: colors.text, marginTop: spacing.xs },
  gap: { marginBottom: spacing.sm + 2 },
});
