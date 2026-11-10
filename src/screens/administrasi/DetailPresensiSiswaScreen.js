// Detail Presensi Siswa — Tabel 2.1 no. 18 — riwayat kehadiran satu siswa di satu kelas.
// Pemilik: PJ-1 (Annisa).
// Dibuka dari layar Presensi: navigation.navigate(ROUTES.DETAIL_PRESENSI_SISWA, { classId, studentId, studentName })
import { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Avatar, Badge, Card, EmptyState, InfoBox, LoadingView, ProgressRing, Screen, SectionHeader } from '../../components';
import { ATTENDANCE_STATUSES, formatSessionDate, getStudentAttendance } from '../../services/administrasi';
import { colors, fonts, fontSize, radius, spacing } from '../../theme';
import { ATTENDANCE_TONES } from '../../theme/tones';

const STATUS_LABEL = Object.fromEntries(ATTENDANCE_STATUSES.map((status) => [status.value, status.label]));
const STATUS_BADGE = { hadir: 'mint', izin: 'sky', sakit: 'cream', alpa: 'rose' };

export default function DetailPresensiSiswaScreen({ route }) {
  const { classId, studentId, studentName } = route.params ?? {};

  const [data, setData] = useState(null); // { history, counts }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await getStudentAttendance(classId, studentId));
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, [classId, studentId]);

  useFocusEffect(
    useCallback(() => {
      if (classId && studentId) load();
    }, [classId, studentId, load])
  );

  async function handleRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  if (!classId || !studentId) {
    return (
      <Screen edges={['bottom']}>
        <EmptyState title="Siswa tidak ditemukan" message="Buka layar ini dari daftar siswa di Presensi." />
      </Screen>
    );
  }

  if (!data && !error) return <LoadingView />;

  const counts = data?.counts;
  const attendanceRate = counts?.total ? Math.round((counts.hadir / counts.total) * 100) : null;

  return (
    <Screen edges={['bottom']} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <Card style={styles.hero}>
        <View style={styles.heroInfo}>
          <Avatar name={studentName} size={52} />
          <Text style={styles.name} numberOfLines={2}>
            {studentName ?? 'Siswa'}
          </Text>
          <Text style={styles.meta}>
            {attendanceRate === null
              ? 'Belum ada presensi yang dicatat.'
              : `Hadir ${counts.hadir} dari ${counts.total} pertemuan`}
          </Text>
        </View>
        <ProgressRing value={(attendanceRate ?? 0) / 100} size={92}>
          <Text style={styles.ringValue}>{attendanceRate === null ? '-' : `${attendanceRate}%`}</Text>
          <Text style={styles.ringLabel}>kehadiran</Text>
        </ProgressRing>
      </Card>

      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      {counts ? (
        <View style={styles.summary}>
          {ATTENDANCE_STATUSES.map((status) => {
            const tone = ATTENDANCE_TONES[status.value];
            return (
              <View key={status.value} style={[styles.summaryBox, { backgroundColor: tone.bg, borderColor: tone.border }]}>
                <Text style={[styles.summaryCount, { color: tone.ink }]}>{counts[status.value]}</Text>
                <Text style={[styles.summaryLabel, { color: tone.ink }]}>{status.label}</Text>
              </View>
            );
          })}
        </View>
      ) : null}

      <SectionHeader title="Riwayat pertemuan" />

      {data?.history.length === 0 ? (
        <EmptyState title="Belum ada pertemuan" message="Riwayat muncul setelah guru membuat pertemuan di Presensi." />
      ) : null}

      {data?.history.map(({ session, status, note }) => (
        <Card key={session.id} style={styles.row}>
          <View style={[styles.dot, { backgroundColor: status ? ATTENDANCE_TONES[status].color : colors.border }]} />
          <View style={styles.rowInfo}>
            <Text style={styles.rowTitle}>Pertemuan ke-{session.meeting_number}</Text>
            <Text style={styles.meta}>
              {formatSessionDate(session.session_date)}
              {session.topic ? ` · ${session.topic}` : ''}
            </Text>
            {note ? <Text style={styles.note}>Catatan: {note}</Text> : null}
          </View>
          <Badge label={status ? STATUS_LABEL[status] : 'Belum dicatat'} tone={status ? STATUS_BADGE[status] : 'neutral'} />
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },
  hero: { flexDirection: 'row', alignItems: 'center' },
  heroInfo: { flex: 1, marginRight: spacing.md },
  name: { fontFamily: fonts.black, fontSize: fontSize.title, color: colors.text, marginTop: spacing.sm },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
  ringValue: { fontFamily: fonts.black, fontSize: fontSize.subtitle + 1, color: colors.text },
  ringLabel: { fontFamily: fonts.semibold, fontSize: 10, color: colors.textMuted, marginTop: -2 },

  summary: { flexDirection: 'row', gap: spacing.sm },
  summaryBox: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm + 2, borderWidth: 1.5, borderRadius: radius.lg },
  summaryCount: { fontFamily: fonts.black, fontSize: fontSize.title },
  summaryLabel: { fontFamily: fonts.bold, fontSize: fontSize.caption - 1 },

  row: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: spacing.md },
  rowInfo: { flex: 1, marginRight: spacing.sm },
  rowTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text },
  note: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.text, marginTop: spacing.xs },
});