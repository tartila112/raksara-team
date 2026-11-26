// Rekap Kelas — kehadiran, nilai, tugas, dan materi setiap siswa dalam satu kelas, plus ekspor CSV.
// Pemilik: PJ-1 (Annisa).
// route.params: { classId? }
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Platform, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, Button, Card, ClassPicker, EmptyState, InfoBox, LoadingView, Screen } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { ATTENDANCE_STATUSES, todayDateString } from '../../services/administrasi';
import { getTeachingClasses } from '../../services/kelas';
import { getClassRecap, KKM_PERCENT, recapToCsv } from '../../services/progres';
import { colors, fonts, fontSize, radius, spacing } from '../../theme';
import { ATTENDANCE_TONES } from '../../theme/tones';

// Tulis CSV ke folder cache HP lalu buka lembar berbagi (WA, Drive, Email, Simpan ke File, ...).
// Di web (expo-file-system & expo-sharing tidak tersedia), berkas langsung diunduh browser.
async function shareCsvFile(kelas, csv) {
  const safeName = kelas.name.replace(/[^\w-]+/g, '_');
  const fileName = `rekap-${safeName}-${todayDateString()}.csv`;

  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }

  const file = new File(Paths.cache, fileName);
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

function Metric({ icon, label, value, warn, bg, fg }) {
  return (
    <View style={[styles.metric, { backgroundColor: warn ? colors.rose : bg }]}>
      <Ionicons name={icon} size={14} color={warn ? colors.danger : fg} />
      <Text style={[styles.metricValue, { color: warn ? colors.danger : colors.text }]}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function TotalPill({ icon, text }) {
  return (
    <View style={styles.totalPill}>
      <Ionicons name={icon} size={13} color={colors.primaryDark} />
      <Text style={styles.totalText}>{text}</Text>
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

  function handleChangeClass(id) {
    if (!id || id === classId) return;
    setRecap(null);
    setClassId(id);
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
      <Screen edges={['bottom']}>
        <EmptyState
          title={error ? 'Gagal memuat kelas' : 'Belum ada kelas'}
          message={error ?? 'Buat kelas dulu untuk melihat rekap.'}
          mood={error ? 'sad' : 'think'}
        />
        {!error ? <Button title="Buat Kelas" icon="add" onPress={() => navigation.navigate(ROUTES.BUAT_KELAS)} /> : null}
      </Screen>
    );
  }

  const percentText = (value) => (value === null || value === undefined ? '-' : `${value}%`);

  return (
    <Screen edges={['bottom']} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <ClassPicker classes={classes} classId={classId} onChange={handleChangeClass} />

      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      {recap === null && !error ? <ActivityIndicator color={colors.primary} style={styles.spinner} /> : null}

      {recap ? (
        <>
          <View style={styles.totals}>
            <TotalPill icon="people" text={`${recap.rows.length} siswa`} />
            <TotalPill icon="calendar" text={`${recap.totals.sessions} pertemuan`} />
            <TotalPill icon="document-text" text={`${recap.totals.assignments} tugas`} />
            <TotalPill icon="book" text={`${recap.totals.materials} materi`} />
          </View>

          <Button
            title="Unduh / Bagikan Rekap (CSV)"
            icon="download-outline"
            onPress={handleExport}
            loading={exporting}
            disabled={!recap.rows.length}
            style={styles.gapSmall}
          />
          <InfoBox
            tone="lavender"
            icon="grid"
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
              <View style={styles.head}>
                <Avatar name={row.student.full_name} size={42} />
                <View style={styles.headText}>
                  <Text style={styles.name} numberOfLines={1}>
                    {row.student.full_name}
                  </Text>
                  <Text style={styles.nis}>{row.student.nis ? `NIS ${row.student.nis}` : 'NIS -'}</Text>
                </View>
              </View>

              <View style={styles.attendance}>
                {ATTENDANCE_STATUSES.map((status) => {
                  const tone = ATTENDANCE_TONES[status.value];
                  return (
                    <View key={status.value} style={[styles.attendancePill, { backgroundColor: tone.bg }]}>
                      <Text style={[styles.attendanceText, { color: tone.ink }]}>
                        {status.label} {row.attendance[status.value]}
                      </Text>
                    </View>
                  );
                })}
              </View>

              <View style={styles.metrics}>
                <Metric icon="calendar" label="Kehadiran" value={percentText(row.attendancePercent)} bg={colors.mint} fg={colors.successDark} />
                <Metric
                  icon="star"
                  label="Nilai"
                  value={row.averageScore ?? '-'}
                  warn={row.averageScore !== null && row.averageScore < KKM_PERCENT}
                  bg={colors.lavender}
                  fg={colors.primary}
                />
                <Metric
                  icon="document-text"
                  label="Tugas"
                  value={`${row.submitted}/${recap.totals.assignments}`}
                  bg={colors.cream}
                  fg={colors.creamText}
                />
                <Metric
                  icon="book"
                  label="Materi"
                  value={`${row.materialsDone}/${recap.totals.materials}`}
                  bg={colors.sky}
                  fg={colors.skyText}
                />
              </View>
            </Card>
          ))}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },
  gapSmall: { marginBottom: spacing.sm + 2 },
  gapLarge: { marginBottom: spacing.lg },
  spinner: { marginVertical: spacing.xl },

  totals: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2, marginBottom: spacing.md },
  totalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
  },
  totalText: { fontFamily: fonts.bold, fontSize: fontSize.caption, color: colors.text },

  head: { flexDirection: 'row', alignItems: 'center' },
  headText: { flex: 1, marginLeft: spacing.md, marginRight: spacing.sm },
  name: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text },
  nis: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 1 },
  attendance: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2, marginTop: spacing.sm + 2 },
  attendancePill: { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.pill },
  attendanceText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1 },

  metrics: { flexDirection: 'row', gap: spacing.xs + 2, marginTop: spacing.md },
  metric: { flex: 1, alignItems: 'center', borderRadius: radius.md, paddingVertical: spacing.sm + 2 },
  metricValue: { fontFamily: fonts.black, fontSize: fontSize.body + 1, marginTop: 3 },
  metricLabel: { fontFamily: fonts.bold, fontSize: fontSize.caption - 2, color: colors.textMuted, marginTop: 1 },
});