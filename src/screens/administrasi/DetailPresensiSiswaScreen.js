// Detail Presensi Siswa — Tabel 2.1 no. 18 — riwayat kehadiran satu siswa di satu kelas.
// Pemilik: PJ-1 (Annisa).
// Dibuka dari layar Presensi: navigation.navigate(ROUTES.DETAIL_PRESENSI_SISWA, { classId, studentId, studentName })
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Card, EmptyState, LoadingView } from '../../components';
import { ATTENDANCE_STATUSES, formatSessionDate, getStudentAttendance } from '../../services/administrasi';
import { colors, fontSize, radius, spacing } from '../../theme';

// Sama dengan di PresensiScreen: box = latar & garis, text = warna huruf.
const STATUS_STYLE = {
  hadir: { box: { backgroundColor: colors.mint, borderColor: colors.mintBorder }, text: colors.successDark },
  izin: { box: { backgroundColor: colors.lavender, borderColor: colors.lavenderBorder }, text: colors.primaryDark },
  sakit: { box: { backgroundColor: colors.cream, borderColor: colors.creamBorder }, text: colors.text },
  alpa: { box: { backgroundColor: colors.background, borderColor: colors.danger }, text: colors.danger },
};

const STATUS_LABEL = Object.fromEntries(ATTENDANCE_STATUSES.map((status) => [status.value, status.label]));

export default function DetailPresensiSiswaScreen({ route }) {
  const { classId, studentId, studentName } = route.params ?? {};

  const [data, setData] = useState(null); // { history, counts }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await getStudentAttendance(classId, studentId));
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
      <View style={styles.content}>
        <EmptyState title="Siswa tidak ditemukan" message="Buka layar ini dari daftar siswa di Presensi." />
      </View>
    );
  }

  if (!data && !error) return <LoadingView />;

  const counts = data?.counts;
  const attendanceRate = counts?.total ? Math.round((counts.hadir / counts.total) * 100) : null;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
    >
      <Text style={styles.title}>{studentName ?? 'Siswa'}</Text>
      <Text style={styles.subtitle}>
        {attendanceRate === null
          ? 'Belum ada presensi yang dicatat.'
          : `Kehadiran ${attendanceRate}% · ${counts.hadir} dari ${counts.total} pertemuan`}
      </Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {counts ? (
        <View style={styles.summary}>
          {ATTENDANCE_STATUSES.map((status) => (
            <View key={status.value} style={[styles.summaryBox, STATUS_STYLE[status.value].box]}>
              <Text style={[styles.summaryCount, { color: STATUS_STYLE[status.value].text }]}>
                {counts[status.value]}
              </Text>
              <Text style={styles.summaryLabel}>{status.label}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <Text style={styles.sectionTitle}>Riwayat pertemuan</Text>

      {data?.history.length === 0 ? (
        <EmptyState title="Belum ada pertemuan" message="Riwayat muncul setelah guru membuat pertemuan di Presensi." />
      ) : null}

      {data?.history.map(({ session, status, note }) => {
        const tone = status ? STATUS_STYLE[status] : null;
        return (
          <Card key={session.id} style={styles.card}>
            <View style={styles.cardInfo}>
              <Text style={styles.cardTitle}>Pertemuan ke-{session.meeting_number}</Text>
              <Text style={styles.meta}>
                {formatSessionDate(session.session_date)}
                {session.topic ? ` · ${session.topic}` : ''}
              </Text>
              {note ? <Text style={styles.note}>Catatan: {note}</Text> : null}
            </View>
            <View style={[styles.badge, tone ? tone.box : styles.badgeEmpty]}>
              <Text style={[styles.badgeText, { color: tone ? tone.text : colors.textMuted }]}>
                {status ? STATUS_LABEL[status] : 'Belum dicatat'}
              </Text>
            </View>
          </Card>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: spacing.lg, backgroundColor: colors.background },
  title: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs, marginBottom: spacing.lg },
  error: { color: colors.danger, fontSize: fontSize.caption, marginBottom: spacing.md },
  sectionTitle: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },

  summary: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  summaryBox: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderWidth: 1, borderRadius: radius.md },
  summaryCount: { fontSize: fontSize.title, fontWeight: '700' },
  summaryLabel: { fontSize: fontSize.caption, color: colors.textMuted },

  card: { flexDirection: 'row', alignItems: 'center' },
  cardInfo: { flex: 1, marginRight: spacing.sm },
  cardTitle: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
  note: { fontSize: fontSize.caption, color: colors.text, marginTop: spacing.xs },
  badge: { borderWidth: 1, borderRadius: radius.pill, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm + 2 },
  badgeEmpty: { borderColor: colors.border, backgroundColor: colors.surface },
  badgeText: { fontSize: fontSize.caption, fontWeight: '700' },
});