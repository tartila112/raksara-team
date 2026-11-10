// Detail Tugas — Tabel 2.1 no. 12 — instruksi, tenggat, dan unggah berkas jawaban.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// route.params: { assignmentId }
// Tampilan mengikuti status: belum dikumpulkan → pilih & kumpulkan berkas; menunggu penilaian →
// berkas terkirim (+ kumpul ulang); sudah dinilai → tombol ke Detail Nilai. Latihan → Mulai Latihan.
import { useCallback, useState } from 'react';
import { Linking, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Button, EmptyState, FilePickerField, InfoBox, LoadingView, Screen, StepHeader } from '../../components';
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
import { colors, fonts, fontSize, radius, shadow, spacing } from '../../theme';
import { AccentCard, AssignmentHeaderCard, InfoPills, STATUS_META, formatShortDateTime, tugasStyles } from './TugasParts';
import { playFeedback } from '../../lib/feedback';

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
        <Ionicons name="document-text" size={20} color={colors.primary} />
      </View>
      <View style={styles.fileText}>
        <Text style={tugasStyles.eyebrow}>{label}</Text>
        <Text style={styles.fileName} numberOfLines={1}>
          {name}
        </Text>
      </View>
      <View style={styles.fileOpen}>
        <Ionicons name="open-outline" size={16} color={colors.primary} />
      </View>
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
    try {
      const result = await getAssignmentDetail(assignmentId);
      const questionCount =
        result.assignment.type === 'latihan' ? (await getQuestions(assignmentId)).length : 0;
      setDetail({ ...result, questionCount });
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
      playFeedback('kirim');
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
        <EmptyState title="Tugas gagal dimuat" message={error} mood="sad" />
        <Button title="Coba lagi" variant="secondary" onPress={load} />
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
      <StepHeader step={isLatihan ? 'Latihan' : 'Tugas'} />

      <AssignmentHeaderCard assignment={assignment} number={number} />
      <InfoPills
        items={[
          {
            label: assignment.deadline ? formatShortDateTime(assignment.deadline) : 'Tanpa tenggat',
            tone: pastDeadline && status === 'belum' ? 'rose' : 'sky',
            icon: 'calendar-outline',
          },
          {
            label: isLatihan && status === 'belum' ? 'Belum dikerjakan' : statusLabel,
            tone: status === 'dinilai' ? 'mint' : status === 'menunggu' ? 'lavender' : 'cream',
            icon: STATUS_META[status].icon,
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
            icon="list"
            title={`${detail.questionCount} soal pilihan ganda`}
            message={
              submission
                ? 'Kamu sudah mengerjakan latihan ini. Lihat hasil dan pembahasannya, atau ulangi latihan.'
                : 'Nilai langsung keluar setelah kamu mengumpulkan jawaban.'
            }
            style={tugasStyles.gap}
          />
          {submission ? (
            <Button
              title="Lihat Hasil Latihan"
              icon="arrow-forward"
              onPress={() => navigation.navigate(ROUTES.HASIL_LATIHAN, { assignmentId })}
            />
          ) : (
            <Button
              title="Mulai Latihan"
              icon="play"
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
          <InfoBox
            tone="sky"
            message="Nilai dan feedback akan muncul di halaman Progres setelah guru menyelesaikan penilaian."
            style={tugasStyles.gap}
          />
          <Button
            title="Lihat Progres"
            icon="arrow-forward"
            onPress={() => navigation.navigate(ROUTES.SISWA_TABS, { screen: ROUTES.PROGRES })}
            style={styles.gapSmall}
          />
          <Button title="Ganti berkas jawaban" variant="secondary" onPress={() => setResubmitting(true)} />
        </>
      ) : null}

      {!isLatihan && status === 'dinilai' ? (
        <Button
          title="Lihat Nilai & Feedback"
          icon="arrow-forward"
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
            <InfoBox tone="cream" message="Tenggat sudah lewat. Pengumpulan akan ditandai terlambat." style={styles.gapSmall} />
          ) : null}
          {submitError ? <InfoBox tone="rose" message={submitError} style={styles.gapSmall} /> : null}
          <Button
            title={resubmitting ? 'Kumpulkan Ulang' : 'Kumpulkan Tugas'}
            icon="paper-plane"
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
          <AccentCard eyebrow="SEBELUM MENGUMPULKAN" tone="cream" style={styles.topGap}>
            {resubmitting
              ? 'Berkas lama akan diganti dan nilai sebelumnya dihapus. Tugas kembali masuk antrean penilaian guru.'
              : 'Periksa nama berkas dan pastikan jawaban lengkap. Setelah terkirim, tugas masuk antrean penilaian guru.'}
          </AccentCard>
        </>
      ) : null}

      {!showPicker && submitError ? <InfoBox tone="rose" message={submitError} style={styles.topGap} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.75 },
  topGap: { marginTop: spacing.md },
  gapSmall: { marginBottom: spacing.sm + 2 },
  note: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.caption,
    color: colors.textMuted,
    marginTop: spacing.sm,
    textAlign: 'center',
  },

  fileRow: {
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
  picker: { marginBottom: spacing.md },
});