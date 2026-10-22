// Tugas Terkumpul — konfirmasi berkas jawaban berhasil dikumpulkan.
// Pemilik: PJ-2.
// route.params: { assignmentId } — dibuka dari Detail Tugas setelah kumpul (navigation.replace).
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, LoadingView, Screen } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { fileNameFromPath, getAssignmentDetail } from '../../services/tugas';
import { colors, fontSize, radius, spacing } from '../../theme';
import { ScreenTitle, tugasStyles } from './TugasParts';

// ISO → 'Rabu 21.40'
function formatDayTime(isoString) {
  const date = new Date(isoString);
  const day = date.toLocaleDateString('id-ID', { weekday: 'long' });
  return `${day} ${String(date.getHours()).padStart(2, '0')}.${String(date.getMinutes()).padStart(2, '0')}`;
}

function Row({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel} numberOfLines={1}>
        {label}
      </Text>
      <Text style={styles.rowValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

export default function TugasTerkumpulScreen({ navigation, route }) {
  const { assignmentId } = route.params ?? {};
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getAssignmentDetail(assignmentId)
      .then(setDetail)
      .catch((e) => setError(e.message));
  }, [assignmentId]);

  if (!detail && !error) return <LoadingView />;

  const submission = detail?.submission;

  return (
    <Screen>
      <ScreenTitle>Tugas Terkumpul</ScreenTitle>

      <View style={styles.checkBox}>
        <Ionicons name="checkmark-sharp" size={72} color={colors.successDark} />
      </View>
      <View style={styles.banner}>
        <Text style={styles.bannerText}>Tugas berhasil dikumpulkan</Text>
      </View>

      {error ? <Text style={tugasStyles.error}>{error}</Text> : null}
      {detail && submission ? (
        <>
          <Row label={detail.assignment.title} value={fileNameFromPath(submission.file_url) ?? '-'} />
          <Row label="Waktu kirim" value={formatDayTime(submission.submitted_at)} />
          <View style={styles.status}>
            <Text style={styles.statusText}>
              Status: Menunggu penilaian{detail.late ? ' · terlambat' : ''}
            </Text>
          </View>
        </>
      ) : null}

      <Button
        title="Lihat Progres"
        onPress={() => navigation.navigate(ROUTES.SISWA_TABS, { screen: ROUTES.PROGRES })}
        style={styles.gap}
      />
      <Button
        title="Kembali ke Beranda"
        variant="outline"
        onPress={() => navigation.navigate(ROUTES.SISWA_TABS, { screen: ROUTES.DASHBOARD_SISWA })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  checkBox: {
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.mint,
    borderWidth: 1,
    borderColor: colors.mintBorder,
    borderRadius: radius.lg,
    marginBottom: spacing.sm + 2,
  },
  banner: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.sm + 2,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  bannerText: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLabel: { flexShrink: 1, fontSize: fontSize.body, color: colors.text },
  rowValue: { flexShrink: 1, fontSize: fontSize.body, color: colors.text, textAlign: 'right' },
  status: {
    backgroundColor: colors.lavender,
    borderRadius: radius.md,
    padding: spacing.md - 4,
    paddingHorizontal: spacing.md,
    marginVertical: spacing.md,
  },
  statusText: { fontSize: fontSize.body, color: colors.primaryDark, fontWeight: '600' },
  gap: { marginBottom: spacing.sm + 2 },
});
