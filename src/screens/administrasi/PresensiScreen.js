// Presensi — Tabel 2.1 no. 17 — guru mencatat hadir, izin, sakit, alpa per pertemuan.
// Pemilik: PJ-1 (Annisa).
// Alur: pilih kelas → daftar pertemuan (+ buat baru) → buka pertemuan → tandai status siswa → Simpan.
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  AppTextInput,
  Avatar,
  Button,
  Card,
  ClassPicker,
  EmptyState,
  InfoBox,
  LoadingView,
  Screen,
  SectionHeader,
} from '../../components';
import { ROUTES } from '../../navigation/routes';
import {
  ATTENDANCE_STATUSES,
  countAttendance,
  createAttendanceSession,
  deleteAttendanceSession,
  formatSessionDate,
  getAttendanceSessions,
  getNextMeetingNumber,
  getSessionAttendance,
  saveAttendance,
  todayDateString,
} from '../../services/administrasi';
import { getTeachingClasses } from '../../services/kelas';
import { colors, fonts, fontSize, gradients, radius, shadow, spacing } from '../../theme';
import { ATTENDANCE_TONES } from '../../theme/tones';
import { playFeedback } from '../../lib/feedback';

// Pilih kelas yang sama jika masih ada, jika tidak kelas pertama.
const keepOrFirst = (data, current) => (data.some((kelas) => kelas.id === current) ? current : data[0]?.id ?? null);

function StatusSummary({ counts }) {
  return (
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
  );
}

export default function PresensiScreen({ navigation }) {
  // Kelas
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState(null);
  const [loadingClasses, setLoadingClasses] = useState(true);

  // Daftar pertemuan (null = sedang dimuat)
  const [sessions, setSessions] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Form pertemuan baru
  const [showForm, setShowForm] = useState(false);
  const [meetingNumber, setMeetingNumber] = useState('');
  const [topic, setTopic] = useState('');
  const [formError, setFormError] = useState(null);
  const [creating, setCreating] = useState(false);

  // Pertemuan yang sedang dibuka (null = tampilan daftar)
  const [activeSession, setActiveSession] = useState(null);
  const [roster, setRoster] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  const [error, setError] = useState(null);

  const loadSessions = useCallback(async (id) => {
    try {
      setSessions(await getAttendanceSessions(id));
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getTeachingClasses()
      .then((data) => {
        if (!active) return;
        setClasses(data);
        setClassId((current) => keepOrFirst(data, current));
      })
      .catch((e) => active && setError(e.message))
      .finally(() => active && setLoadingClasses(false));
    return () => {
      active = false;
    };
  }, []);

  // Muat ulang daftar pertemuan setiap tab dibuka, kelas diganti, atau kembali dari satu pertemuan.
  useFocusEffect(
    useCallback(() => {
      if (classId && !activeSession) loadSessions(classId);
    }, [classId, activeSession, loadSessions])
  );

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const data = await getTeachingClasses();
      setClasses(data);
      const nextId = keepOrFirst(data, classId);
      setClassId(nextId);
      if (nextId) await loadSessions(nextId);
    } catch (e) {
      setError(e.message);
    } finally {
      setRefreshing(false);
    }
  }

  function handleChangeClass(id) {
    setSessions(null);
    setShowForm(false);
    setClassId(id);
  }

  async function openForm() {
    setFormError(null);
    setTopic('');
    setShowForm(true);
    try {
      setMeetingNumber(String(await getNextMeetingNumber(classId)));
    } catch (e) {
      setFormError(e.message);
    }
  }

  async function handleCreate() {
    const number = Number(meetingNumber);
    if (!Number.isInteger(number) || number < 1) {
      setFormError('Isi nomor pertemuan dengan angka, mis. 1.');
      return;
    }
    setCreating(true);
    setFormError(null);
    try {
      const session = await createAttendanceSession({ classId, meetingNumber: number, topic });
      setShowForm(false);
      openSession(session);
    } catch (e) {
      setFormError(e.message);
    } finally {
      setCreating(false);
    }
  }

  function openSession(session) {
    setActiveSession(session);
    setRoster(null);
    setDirty(false);
    setNotice(null);
    setError(null);
    getSessionAttendance(session.id, classId)
      .then(setRoster)
      .catch((e) => setError(e.message));
  }

  function closeSession() {
    if (!dirty) {
      setActiveSession(null);
      return;
    }
    Alert.alert('Presensi belum disimpan', 'Perubahan status akan hilang jika keluar sekarang.', [
      { text: 'Tetap di sini', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: () => setActiveSession(null) },
    ]);
  }

  function setStatus(studentId, status) {
    setRoster((rows) => rows.map((row) => (row.student.id === studentId ? { ...row, status } : row)));
    setDirty(true);
    setNotice(null);
  }

  function markAllPresent() {
    setRoster((rows) => rows.map((row) => ({ ...row, status: 'hadir' })));
    setDirty(true);
    setNotice(null);
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      await saveAttendance(
        activeSession.id,
        roster.map((row) => ({ studentId: row.student.id, status: row.status, note: row.note }))
      );
      playFeedback('simpan');
      setRoster((rows) => rows.map((row) => ({ ...row, isSaved: true })));
      setDirty(false);
      setNotice(`Presensi pertemuan ke-${activeSession.meeting_number} tersimpan.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  function handleDelete() {
    Alert.alert(
      'Hapus pertemuan?',
      `Pertemuan ke-${activeSession.meeting_number} beserta seluruh catatan presensinya akan dihapus.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAttendanceSession(activeSession.id);
              setDirty(false);
              setActiveSession(null);
            } catch (e) {
              setError(e.message);
            }
          },
        },
      ]
    );
  }

  // ---------------------------------------------------------------------
  // Tampilan
  // ---------------------------------------------------------------------

  if (loadingClasses) return <LoadingView />;

  if (!classes.length) {
    return (
      <Screen edges={[]}>
        <EmptyState
          title={error ? 'Gagal memuat kelas' : 'Belum ada kelas'}
          message={error ?? 'Buat kelas dulu agar bisa mencatat presensi siswa.'}
        />
        {!error ? <Button title="Buat Kelas" onPress={() => navigation.navigate(ROUTES.BUAT_KELAS)} /> : null}
      </Screen>
    );
  }

  // Satu pertemuan: tandai status setiap siswa. Tombol Simpan menempel di bawah.
  if (activeSession) {
    const counts = roster ? countAttendance(roster) : null;
    const unsaved = roster ? roster.filter((row) => !row.isSaved).length : 0;
    const footer = roster?.length ? (
      <View>
        <Text style={styles.footerNote}>
          {dirty ? 'Ada perubahan yang belum disimpan' : unsaved ? `${unsaved} siswa belum disimpan` : 'Semua sudah tersimpan'}
        </Text>
        <Button title="Simpan Presensi" icon="checkmark" onPress={handleSave} loading={saving} />
      </View>
    ) : null;

    return (
      <Screen edges={[]} footer={footer}>
        <Pressable onPress={closeSession} hitSlop={8} style={styles.back} accessibilityRole="button">
          <View style={styles.backCircle}>
            <Ionicons name="chevron-back" size={18} color={colors.primaryDark} />
          </View>
          <Text style={styles.backText}>Daftar pertemuan</Text>
        </Pressable>

        <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.sessionHero}>
          <Text style={styles.sessionEyebrow}>Pertemuan ke-{activeSession.meeting_number}</Text>
          <Text style={styles.sessionTitle} numberOfLines={2}>
            {activeSession.topic || 'Tanpa topik'}
          </Text>
          <Text style={styles.sessionDate}>{formatSessionDate(activeSession.session_date)}</Text>
        </LinearGradient>

        {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}
        {notice ? <InfoBox tone="mint" title="Tersimpan" message={notice} style={styles.gap} /> : null}

        {roster === null && !error ? <ActivityIndicator color={colors.primary} style={styles.spinner} /> : null}

        {roster?.length === 0 ? (
          <EmptyState title="Belum ada siswa" message="Bagikan kode kelas agar siswa bisa bergabung." />
        ) : null}

        {roster?.length ? (
          <>
            <StatusSummary counts={counts} />

            <View style={styles.listHead}>
              <Text style={styles.listTitle}>{roster.length} siswa</Text>
              <Pressable onPress={markAllPresent} hitSlop={8} style={styles.allPresent} accessibilityRole="button">
                <Ionicons name="checkmark-done" size={16} color={colors.successDark} />
                <Text style={styles.allPresentText}>Semua hadir</Text>
              </Pressable>
            </View>

            {roster.map((row) => (
              <Card key={row.student.id} style={styles.studentCard}>
                <Pressable
                  style={styles.studentInfo}
                  onPress={() =>
                    navigation.navigate(ROUTES.DETAIL_PRESENSI_SISWA, {
                      classId,
                      studentId: row.student.id,
                      studentName: row.student.full_name,
                    })
                  }
                  accessibilityRole="button"
                  accessibilityHint="Buka riwayat presensi siswa"
                >
                  <Avatar name={row.student.full_name} size={38} />
                  <View style={styles.studentText}>
                    <Text style={styles.name} numberOfLines={1}>
                      {row.student.full_name}
                    </Text>
                    <Text style={styles.meta} numberOfLines={1}>
                      {row.student.nis ? `NIS ${row.student.nis}` : 'NIS -'}
                      {row.isSaved ? '' : ' · belum disimpan'}
                    </Text>
                  </View>
                </Pressable>
                <View style={styles.pills}>
                  {ATTENDANCE_STATUSES.map((status) => {
                    const selected = row.status === status.value;
                    const tone = ATTENDANCE_TONES[status.value];
                    return (
                      <Pressable
                        key={status.value}
                        onPress={() => setStatus(row.student.id, status.value)}
                        accessibilityRole="button"
                        accessibilityLabel={`${status.label}: ${row.student.full_name}`}
                        accessibilityState={{ selected }}
                        style={({ pressed }) => [
                          styles.pill,
                          selected && { backgroundColor: tone.color, borderColor: tone.color },
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text style={[styles.pillText, selected && styles.pillTextSelected]}>{status.short}</Text>
                        <Text style={[styles.pillLabel, selected && styles.pillTextSelected]}>{status.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Card>
            ))}
          </>
        ) : null}

        <Pressable onPress={handleDelete} style={styles.delete} accessibilityRole="button">
          <Ionicons name="trash-outline" size={16} color={colors.danger} />
          <Text style={styles.deleteText}>Hapus pertemuan ini</Text>
        </Pressable>
      </Screen>
    );
  }

  // Daftar pertemuan satu kelas.
  return (
    <Screen edges={[]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <ClassPicker classes={classes} classId={classId} onChange={handleChangeClass} />

      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      {showForm ? (
        <Card>
          <Text style={styles.cardTitle}>Pertemuan baru</Text>
          <Text style={styles.meta}>Tanggal: {formatSessionDate(todayDateString())}</Text>
          <View style={styles.formGap} />
          <AppTextInput
            label="Pertemuan ke-"
            icon="list-outline"
            value={meetingNumber}
            onChangeText={setMeetingNumber}
            keyboardType="number-pad"
          />
          <AppTextInput
            label="Topik (opsional)"
            icon="bookmark-outline"
            placeholder="Contoh: Pengenalan Jaringan"
            value={topic}
            onChangeText={setTopic}
          />
          {formError ? <InfoBox tone="rose" message={formError} style={styles.gap} /> : null}
          <Button title="Mulai Presensi" icon="arrow-forward" onPress={handleCreate} loading={creating} style={styles.gap} />
          <Button title="Batal" variant="outline" onPress={() => setShowForm(false)} />
        </Card>
      ) : (
        <Button title="Pertemuan baru" icon="add" onPress={openForm} />
      )}

      <SectionHeader title="Daftar pertemuan" />

      {sessions === null && !error ? <ActivityIndicator color={colors.primary} style={styles.spinner} /> : null}

      {sessions?.length === 0 ? (
        <EmptyState title="Belum ada pertemuan" message="Tekan “Pertemuan baru” untuk mulai mencatat presensi." />
      ) : null}

      {sessions?.map((session) => (
        <Card key={session.id} onPress={() => openSession(session)} style={styles.sessionCard}>
          <LinearGradient colors={gradients.violet} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.number}>
            <Text style={styles.numberText}>{session.meeting_number}</Text>
          </LinearGradient>
          <View style={styles.sessionInfo}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {session.topic || `Pertemuan ke-${session.meeting_number}`}
            </Text>
            <Text style={styles.meta}>{formatSessionDate(session.session_date)}</Text>
            {session.counts.total ? (
              <View style={styles.countRow}>
                {ATTENDANCE_STATUSES.map((status) => {
                  const tone = ATTENDANCE_TONES[status.value];
                  return (
                    <View key={status.value} style={[styles.countChip, { backgroundColor: tone.bg }]}>
                      <Text style={[styles.countText, { color: tone.ink }]}>
                        {status.short} {session.counts[status.value]}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ) : (
              <Text style={styles.notRecorded}>Belum dicatat</Text>
            )}
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },
  formGap: { height: spacing.md },
  spinner: { marginVertical: spacing.xl },
  pressed: { transform: [{ scale: 0.92 }] },

  cardTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.body + 1, color: colors.text },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },

  // Daftar pertemuan
  sessionCard: { flexDirection: 'row', alignItems: 'center' },
  number: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  numberText: { fontFamily: fonts.black, fontSize: fontSize.subtitle + 1, color: colors.white },
  sessionInfo: { flex: 1, marginHorizontal: spacing.md },
  countRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: spacing.xs + 2 },
  countChip: { paddingHorizontal: spacing.sm - 2, paddingVertical: 2, borderRadius: radius.pill },
  countText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1 },
  notRecorded: { fontFamily: fonts.bold, fontSize: fontSize.caption, color: colors.orange, marginTop: spacing.xs },

  // Satu pertemuan
  back: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginBottom: spacing.md },
  backCircle: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    ...shadow.soft,
  },
  backText: { fontFamily: fonts.bold, fontSize: fontSize.body, color: colors.primaryDark },
  sessionHero: { borderRadius: radius.xl, padding: spacing.lg, marginBottom: spacing.md, ...shadow.strong },
  sessionEyebrow: { fontFamily: fonts.bold, fontSize: fontSize.caption, color: 'rgba(255,255,255,0.9)' },
  sessionTitle: { fontFamily: fonts.black, fontSize: fontSize.title + 1, color: colors.white, marginTop: 2 },
  sessionDate: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: 'rgba(255,255,255,0.85)', marginTop: spacing.xs },

  summary: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  summaryBox: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm + 2, borderWidth: 1.5, borderRadius: radius.lg },
  summaryCount: { fontFamily: fonts.black, fontSize: fontSize.title + 1 },
  summaryLabel: { fontFamily: fonts.bold, fontSize: fontSize.caption - 1 },

  listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  listTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.subtitle, color: colors.text },
  allPresent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md - 4,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.mint,
  },
  allPresentText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption, color: colors.successDark },

  studentCard: { padding: spacing.md - 2, marginBottom: spacing.sm + 2 },
  studentInfo: { flexDirection: 'row', alignItems: 'center' },
  studentText: { flex: 1, marginLeft: spacing.sm + 2 },
  name: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text },
  pills: { flexDirection: 'row', gap: spacing.xs + 2, marginTop: spacing.sm + 2 },
  pill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pillText: { fontFamily: fonts.black, fontSize: fontSize.body, color: colors.textMuted },
  pillLabel: { fontFamily: fonts.semibold, fontSize: 10, color: colors.textMuted, marginTop: -2 },
  pillTextSelected: { color: colors.white },

  footerNote: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.caption,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: spacing.xs + 2,
  },
  delete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    marginTop: spacing.sm,
  },
  deleteText: { fontFamily: fonts.bold, fontSize: fontSize.caption + 1, color: colors.danger },
});