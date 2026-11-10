// Tugas Terkumpul — konfirmasi berkas jawaban berhasil dikumpulkan.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// route.params: { assignmentId } — dibuka dari Detail Tugas setelah kumpul (navigation.replace).
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, InfoBox, LoadingView, Mascot, Screen, Sparkle } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { fileNameFromPath, getAssignmentDetail } from '../../services/tugas';
import { colors, fonts, fontSize, radius, spacing } from '../../theme';

// ISO → 'Rabu, 21.40'
function formatDayTime(isoString) {
  const date = new Date(isoString);
  const day = date.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' });
  return `${day}, ${String(date.getHours()).padStart(2, '0')}.${String(date.getMinutes()).padStart(2, '0')}`;
}

function Row({ icon, label, value, last }) {
  return (
    <View style={[styles.row, !last && styles.rowBorder]}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={16} color={colors.primary} />
      </View>
      <Text style={styles.rowLabel}>{label}</Text>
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
    <Screen contentStyle={styles.content}>
      <View style={styles.hero}>
        <Sparkle size={18} color="#FFC24B" twinkle style={styles.sparkleLeft} />
        <Sparkle size={14} color={colors.pink} twinkle style={styles.sparkleRight} />
        <Mascot size={150} mood="celebrate" />
      </View>
      <Text style={styles.title}>Tugas Terkumpul!</Text>
      <Text style={styles.subtitle}>Berkasmu sudah terkirim dan masuk antrean penilaian guru.</Text>

      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}
      {detail && submission ? (
        <Card>
          <Row icon="document-text-outline" label="Tugas" value={detail.assignment.title} />
          <Row icon="attach-outline" label="Berkas" value={fileNameFromPath(submission.file_url) ?? '-'} />
          <Row icon="time-outline" label="Waktu kirim" value={formatDayTime(submission.submitted_at)} last />
          <View style={[styles.status, detail.late && styles.statusLate]}>
            <Ionicons name="hourglass-outline" size={14} color={detail.late ? colors.creamText : colors.primaryDark} />
            <Text style={[styles.statusText, detail.late && styles.statusTextLate]}>
              Menunggu penilaian{detail.late ? ' · terlambat' : ''}
            </Text>
          </View>
        </Card>
      ) : null}

      <View style={styles.spacer} />
      <Button
        title="Lihat Progres"
        icon="arrow-forward"
        onPress={() => navigation.navigate(ROUTES.SISWA_TABS, { screen: ROUTES.PROGRES })}
        style={styles.gap}
      />
      <Button
        title="Kembali ke Beranda"
        variant="secondary"
        onPress={() => navigation.navigate(ROUTES.SISWA_TABS, { screen: ROUTES.DASHBOARD_SISWA })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.xl },
  gap: { marginBottom: spacing.sm + 2 },
  hero: { alignItems: 'center', justifyContent: 'center', height: 170 },
  sparkleLeft: { position: 'absolute', left: '24%', top: '8%' },
  sparkleRight: { position: 'absolute', right: '22%', top: '36%' },
  title: { fontFamily: fonts.black, fontSize: fontSize.heading + 2, color: colors.text, textAlign: 'center' },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },

  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm + 2 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm + 2,
  },
  rowLabel: { fontFamily: fonts.semibold, fontSize: fontSize.body, color: colors.textMuted },
  rowValue: { flex: 1, textAlign: 'right', marginLeft: spacing.md, fontFamily: fonts.bold, fontSize: fontSize.body, color: colors.text },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: colors.lavender,
  },
  statusLate: { backgroundColor: colors.cream },
  statusText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption + 1, color: colors.primaryDark },
  statusTextLate: { color: colors.creamText },
  spacer: { flex: 1, minHeight: spacing.lg },
});