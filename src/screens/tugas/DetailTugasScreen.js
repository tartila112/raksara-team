// Detail Tugas — Tabel 2.1 no. 12 — instruksi, tenggat, dan unggah berkas jawaban.
// Pemilik: PJ-2.
// route.params: { assignmentId }
// Tampilan mengikuti status: belum dikumpulkan → pilih & kumpulkan berkas; menunggu penilaian →
// berkas terkirim (+ kumpul ulang); sudah dinilai → tombol ke Detail Nilai. Latihan → Mulai Latihan.
import { useCallback, useState } from 'react';
import { Linking, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Button, FilePickerField, InfoBox, LoadingView, Screen, StepHeader } from '../../components';
import { ROUTES } from '../../navigation/routes';
import {
  fileNameFromPath,
  getAssignmentDetail,
  getAttachmentUrl,
  getQuestions,
  getSubmissionFileUrl,
  isPastDeadline,
  submitTugas,
} from '../../services/tugas';
import { colors, fontSize, radius, spacing } from '../../theme';
import {
  AccentCard,
  AssignmentHeaderCard,
  InfoPills,
  STATUS_META,
  ScreenTitle,
  formatShortDateTime,
  tugasStyles,
} from './TugasParts';

const FILE_TYPES = ['application/pdf', 'application/zip', 'application/x-zip-compressed', 'image/*'];

function FileRow({ label, name, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Buka ${name}`}
      style={({ pressed }) => [styles.fileRow, pressed && styles.pressed]}
    >
      <View style={styles.fileIcon}>
        <Ionicons name="document-text-outline" size={20} color={colors.violet} />
      </View>
      <View style={styles.fileText}>
        <Text style={tugasStyles.eyebrow}>{label}</Text>
        <Text style={styles.fileName} numberOfLines={1}>
          {name}
        </Text>
      </View>
      <Ionicons name="open-outline" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

export default function DetailTugasScreen({ navigation, route }) {
  const { assignmentId } = route.params ?? {};
  const [detail, setDetail] = useState(null); // hasil getAssignmentDetail + questionCount
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [file, setFile] = useState(null);
  const [resubmitting, setResubmitting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const load = useCallback(async () => {
    if (!assignmentId) {
      setError('Tugas tidak ditemukan.');
      return;
    }
    setError(null);
    try {
      const result = await getAssignmentDetail(assignmentId);
      const questionCount =
        result.assignment.type === 'latihan' ? (await getQuestions(assignmentId)).length : 0;
      setDetail({ ...result, questionCount });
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

  async function openStorageFile(getUrl) {
    try {
      const url = await getUrl();
      if (url) await Linking.openURL(url);
    } catch (e) {
      setSubmitError(`Berkas tidak bisa dibuka: ${e.message}`);
    }
  }

  async function handleSubmit() {
    if (!file) {
      setSubmitError('Pilih berkas jawaban dulu.');
      return;
    }
    setSubmitError(null);
    setSubmitting(true);
    try {
      await submitTugas(assignmentId, file);
      navigation.replace(ROUTES.TUGAS_TERKUMPUL, { assignmentId });
    } catch (e) {
      setSubmitError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!detail && !error) return <LoadingView />;

  if (!detail) {
    return (
      <Screen>
        <StepHeader />
        <ScreenTitle>Detail Tugas</ScreenTitle>
        <Text style={tugasStyles.error}>{error}</Text>
        <Button title="Coba lagi" variant="outline" onPress={load} />
      </Screen>
    );
  }

  const { assignment, number, submission, status, late } = detail;
  const isLatihan = assignment.type === 'latihan';
  const pastDeadline = isPastDeadline(assignment);
  const statusLabel = late && status !== 'belum' ? `${STATUS_META[status].label} · terlambat` : STATUS_META[status].label;
  const showPicker = !isLatihan && (status === 'belum' || resubmitting);

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <StepHeader />
      <ScreenTitle>Detail Tugas</ScreenTitle>

      <AssignmentHeaderCard assignment={assignment} number={number} />
      <InfoPills
        items={[
          {
            label: assignment.deadline ? `Tenggat · ${formatShortDateTime(assignment.deadline)}` : 'Tanpa tenggat',
            tone: 'sky',
          },
          {
            label: isLatihan && status === 'belum' ? 'Belum dikerjakan' : statusLabel,
            tone: status === 'dinilai' ? 'mint' : 'cream',
          },
        ]}
      />

      <AccentCard eyebrow="INSTRUKSI DARI GURU">
        {assignment.description || 'Tidak ada instruksi tambahan dari guru.'}
      </AccentCard>

      {assignment.attachment_url ? (
        <FileRow
          label="LAMPIRAN DARI GURU"
          name={fileNameFromPath(assignment.attachment_url)}
          onPress={() => openStorageFile(() => getAttachmentUrl(assignment))}
        />
      ) : null}

      {/* Latihan pilihan ganda */}
      {isLatihan ? (
        <>
          <InfoBox
            tone="lavender"
            title={`${detail.questionCount} soal pilihan ganda`}
            message={
              submission
                ? 'Kamu sudah mengerjakan latihan ini. Lihat hasil dan pembahasannya, atau ulangi latihan.'
                : 'Nilai langsung keluar setelah kamu mengumpulkan jawaban.'
            }
            style={tugasStyles.gap}
          />
          {submission ? (
            <Button title="Lihat Hasil Latihan →" onPress={() => navigation.navigate(ROUTES.HASIL_LATIHAN, { assignmentId })} />
          ) : (
            <Button
              title="Mulai Latihan →"
              disabled={!detail.questionCount}
              onPress={() => navigation.navigate(ROUTES.LATIHAN_SOAL, { assignmentId })}
            />
          )}
          {!detail.questionCount ? <Text style={styles.note}>Guru belum menambahkan soal.</Text> : null}
        </>
      ) : null}

      {/* Tugas berkas: sudah ada pengumpulan */}
      {!isLatihan && submission ? (
        <FileRow
          label="BERKAS DIKUMPULKAN"
          name={fileNameFromPath(submission.file_url) ?? 'Berkas jawaban'}
          onPress={() => openStorageFile(() => getSubmissionFileUrl(submission))}
        />
      ) : null}

      {!isLatihan && status === 'menunggu' && !resubmitting ? (
        <>
          <View style={styles.skyInfo}>
            <Ionicons name="information-circle-outline" size={18} color={colors.skyText} />
            <Text style={styles.skyText}>
              Nilai dan feedback akan muncul di halaman Progres setelah guru menyelesaikan penilaian.
            </Text>
          </View>
          <Button
            title="Lihat Progres →"
            onPress={() => navigation.navigate(ROUTES.SISWA_TABS, { screen: ROUTES.PROGRES })}
            style={styles.gapSmall}
          />
          <Button title="Ganti berkas jawaban" variant="secondary" onPress={() => setResubmitting(true)} />
        </>
      ) : null}

      {!isLatihan && status === 'dinilai' ? (
        <Button
          title="Lihat Nilai & Feedback →"
          onPress={() =>
            navigation.navigate(ROUTES.DETAIL_NILAI_TUGAS, { assignmentId, submissionId: submission.id })
          }
        />
      ) : null}

      {/* Pilih & kumpulkan berkas */}
      {showPicker ? (
        <>
          <FilePickerField
            title={resubmitting ? 'Pilih berkas pengganti' : 'Pilih berkas (PDF/ZIP)'}
            hint="PDF, ZIP, atau foto · Pastikan berkas sudah benar"
            type={FILE_TYPES}
            file={file}
            onChange={(picked) => {
              setFile(picked);
              setSubmitError(null);
            }}
            style={styles.picker}
          />
          {pastDeadline ? (
            <Text style={styles.warning}>Tenggat sudah lewat — pengumpulan akan ditandai terlambat.</Text>
          ) : null}
          {submitError ? <Text style={tugasStyles.error}>{submitError}</Text> : null}
          <Button
            title={resubmitting ? 'Kumpulkan Ulang →' : 'Kumpulkan Tugas →'}
            onPress={handleSubmit}
            loading={submitting}
            disabled={!file}
            style={styles.gapSmall}
          />
          {resubmitting ? (
            <Button
              title="Batal"
              variant="outline"
              onPress={() => {
                setResubmitting(false);
                setFile(null);
              }}
              style={styles.gapSmall}
            />
          ) : null}
          <View style={styles.beforeBox}>
            <Text style={tugasStyles.eyebrow}>SEBELUM MENGUMPULKAN</Text>
            <Text style={styles.beforeText}>
              {resubmitting
                ? 'Berkas lama akan diganti dan nilai sebelumnya dihapus. Tugas kembali masuk antrean penilaian guru.'
                : 'Periksa nama berkas dan pastikan jawaban lengkap. Setelah terkirim, tugas masuk antrean penilaian guru.'}
            </Text>
          </View>
        </>
      ) : null}

      {!showPicker && submitError ? <Text style={[tugasStyles.error, styles.topGap]}>{submitError}</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.7 },
  topGap: { marginTop: spacing.md },
  gapSmall: { marginBottom: spacing.sm + 2 },
  note: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: spacing.sm, textAlign: 'center' },

  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    paddingVertical: spacing.md + 4,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    backgroundColor: colors.primarySoft,
    marginBottom: spacing.md,
  },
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
  fileName: { fontSize: fontSize.body + 1, fontWeight: '700', color: colors.text, marginTop: spacing.xs },

  skyInfo: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.sky,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  skyText: { flex: 1, fontSize: fontSize.caption, color: colors.skyText, lineHeight: 18 },

  picker: { marginBottom: spacing.md },
  warning: { fontSize: fontSize.caption, color: '#7A5A12', marginBottom: spacing.sm },
  beforeBox: { backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.sm },
  beforeText: { fontSize: fontSize.caption, color: colors.text, marginTop: spacing.xs, lineHeight: 18 },
});
