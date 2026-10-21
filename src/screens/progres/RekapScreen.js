// Rekap Kelas — guru melihat rekap per siswa (kehadiran, nilai, tugas, materi) dan mengunduh/
// membagikannya sebagai file CSV untuk pihak sekolah (use case "Unduh Rekap untuk Sekolah").
// Pemilik: PJ-1 (Annisa).
// Dibuka dari Dashboard Guru: navigation.navigate(ROUTES.REKAP, { classId? })
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Button, Card, EmptyState, InfoBox, LoadingView, SelectInput } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { todayDateString } from '../../services/administrasi';
import { getTeachingClasses } from '../../services/kelas';
import { getClassRecap, KKM_PERCENT, recapToCsv } from '../../services/progres';
import { colors, fontSize, radius, spacing } from '../../theme';

function classLabel(kelas) {
  return `${kelas.name} · ${kelas.subject}`;
}

// Tulis CSV ke folder cache HP lalu buka lembar berbagi (WA, Drive, Email, Simpan ke File, ...).
async function shareCsvFile(kelas, csv) {
  const safeName = kelas.name.replace(/[^\w-]+/g, '_');
  const file = new File(Paths.cache, `rekap-${safeName}-${todayDateString()}.csv`);
  if (file.exists) file.delete();
  file.create();
  // \uFEFF (BOM) agar Excel membaca huruf non-ASCII dengan benar.
  file.write(`\uFEFF${csv}`);

  if (!(await Sharing.isAvailableAsync())) throw new Error('Fitur berbagi file tidak tersedia di perangkat ini.');
  await Sharing.shareAsync(file.uri, {
    mimeType: 'text/csv',
    dialogTitle: `Rekap ${kelas.name}`,
    UTI: 'public.comma-separated-values-text',
  });
}

function Metric({ label, value, warn }) {
  return (
    <View style={styles.metric}>
      <Text style={[styles.metricValue, warn && styles.metricWarn]}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

export default function RekapScreen({ navigation, route }) {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState(route.params?.classId ?? null);
  const [loadingClasses, setLoadingClasses] = useState(true);

  const [recap, setRecap] = useState(null); // null = sedang dimuat
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);

  const loadRecap = useCallback(async (id) => {
    setError(null);
    try {
      setRecap(await getClassRecap(id));
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    getTeachingClasses()
      .then((data) => {
        setClasses(data);
        setClassId((current) => (data.some((kelas) => kelas.id === current) ? current : data[0]?.id ?? null));
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoadingClasses(false));
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (classId) loadRecap(classId);
    }, [classId, loadRecap])
  );

  async function handleRefresh() {
    setRefreshing(true);
    if (classId) await loadRecap(classId);
    setRefreshing(false);
  }

  function handleChangeClass(label) {
    const kelas = classes.find((item) => classLabel(item) === label);
    if (!kelas || kelas.id === classId) return;
    setRecap(null);
    setClassId(kelas.id);
  }

  async function handleExport() {
    const kelas = classes.find((item) => item.id === classId);
    setExporting(true);
    setError(null);
    try {
      await shareCsvFile(kelas, recapToCsv(kelas, recap));
    } catch (e) {
      setError(e.message);
    } finally {
      setExporting(false);
    }
  }

  if (loadingClasses) return <LoadingView />;

  if (!classes.length) {
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <EmptyState
          title={error ? 'Gagal memuat kelas' : 'Belum ada kelas'}
          message={error ?? 'Buat kelas dulu untuk melihat rekap.'}
        />
        {!error ? <Button title="Buat Kelas" onPress={() => navigation.navigate(ROUTES.BUAT_KELAS)} /> : null}
      </ScrollView>
    );
  }

  const currentClass = classes.find((kelas) => kelas.id === classId);
  const percentText = (value) => (value === null || value === undefined ? '-' : `${value}%`);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
    >
      <Text style={styles.title}>Rekap Kelas</Text>
      <Text style={styles.subtitle}>Kehadiran, nilai, dan materi setiap siswa dalam satu kelas.</Text>

      {classes.length > 1 ? (
        <SelectInput
          label="Kelas"
          value={currentClass ? classLabel(currentClass) : ''}
          options={classes.map(classLabel)}
          onChange={handleChangeClass}
        />
      ) : (
        <Text style={styles.classOnly}>{classLabel(currentClass)}</Text>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {recap === null && !error ? <ActivityIndicator color={colors.primary} style={styles.spinner} /> : null}

      {recap ? (
        <>
          <View style={styles.totals}>
            <Text style={styles.totalsText}>
              {recap.rows.length} siswa · {recap.totals.sessions} pertemuan · {recap.totals.assignments} tugas ·{' '}
              {recap.totals.materials} materi
            </Text>
          </View>

          <Button
            title="Unduh / Bagikan Rekap (CSV)"
            onPress={handleExport}
            loading={exporting}
            disabled={!recap.rows.length}
            style={styles.gap}
          />
          <InfoBox
            tone="lavender"
            message="File CSV bisa dibuka di Excel atau Google Sheets, lalu dikirim ke pihak sekolah."
            style={styles.gapLarge}
          />

          {recap.rows.length === 0 ? (
            <EmptyState title="Belum ada siswa" message="Rekap muncul setelah siswa bergabung ke kelas ini." />
          ) : null}

          {recap.rows.map((row) => (
            <Card
              key={row.student.id}
              onPress={() =>
                navigation.navigate(ROUTES.DETAIL_PRESENSI_SISWA, {
                  classId,
                  studentId: row.student.id,
                  studentName: row.student.full_name,
                })
              }
            >
              <Text style={styles.name} numberOfLines={1}>
                {row.student.full_name}
              </Text>
              <Text style={styles.meta}>
                {row.student.nis ? `NIS ${row.student.nis}` : 'NIS -'} · H {row.attendance.hadir} · I {row.attendance.izin} · S{' '}
                {row.attendance.sakit} · A {row.attendance.alpa}
              </Text>
              <View style={styles.metrics}>
                <Metric label="Kehadiran" value={percentText(row.attendancePercent)} />
                <Metric
                  label="Rata-rata nilai"
                  value={row.averageScore ?? '-'}
                  warn={row.averageScore !== null && row.averageScore < KKM_PERCENT}
                />
                <Metric label="Tugas" value={`${row.submitted}/${recap.totals.assignments}`} />
                <Metric label="Materi" value={`${row.materialsDone}/${recap.totals.materials}`} />
              </View>
            </Card>
          ))}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: spacing.lg, backgroundColor: colors.background },
  title: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs, marginBottom: spacing.lg },
  classOnly: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.md },
  error: { color: colors.danger, fontSize: fontSize.caption, marginBottom: spacing.md },
  spinner: { marginVertical: spacing.xl },
  gap: { marginBottom: spacing.sm },
  gapLarge: { marginBottom: spacing.lg },

  totals: { padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, marginBottom: spacing.md },
  totalsText: { fontSize: fontSize.caption, fontWeight: '600', color: colors.text, textAlign: 'center' },

  name: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
  metrics: { flexDirection: 'row', marginTop: spacing.md },
  metric: { flex: 1, alignItems: 'center' },
  metricValue: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.text },
  metricWarn: { color: colors.danger },
  metricLabel: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2, textAlign: 'center' },
});