// Presensi — Tabel 2.1 no. 17 — guru mencatat hadir, izin, sakit, alpa per pertemuan.
// Pemilik: PJ-1 (Annisa).
// Alur: pilih kelas → daftar pertemuan (+ buat baru) → buka pertemuan → tandai status siswa → Simpan.
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { AppTextInput, Button, Card, EmptyState, InfoBox, LoadingView, SelectInput } from '../../components';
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
import { colors, fontSize, radius, spacing } from '../../theme';

// Warna tombol status saat dipilih (semua dari token tema).
// box = latar & garis, text = warna huruf.
const STATUS_STYLE = {
  hadir: { box: { backgroundColor: colors.mint, borderColor: colors.mintBorder }, text: colors.successDark },
  izin: { box: { backgroundColor: colors.lavender, borderColor: colors.lavenderBorder }, text: colors.primaryDark },
  sakit: { box: { backgroundColor: colors.cream, borderColor: colors.creamBorder }, text: colors.text },
  alpa: { box: { backgroundColor: colors.background, borderColor: colors.danger }, text: colors.danger },
};

function classLabel(kelas) {
  return `${kelas.name} · ${kelas.subject}`;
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

  const loadClasses = useCallback(async () => {
    const data = await getTeachingClasses();
    setClasses(data);
    setClassId((current) => (data.some((kelas) => kelas.id === current) ? current : data[0]?.id ?? null));
  }, []);

  const loadSessions = useCallback(async (id) => {
    setError(null);
    try {
      setSessions(await getAttendanceSessions(id));
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    loadClasses()
      .catch((e) => setError(e.message))
      .finally(() => setLoadingClasses(false));
  }, [loadClasses]);

  // Muat ulang daftar pertemuan setiap tab dibuka, kelas diganti, atau kembali dari satu pertemuan.
  useFocusEffect(
    useCallback(() => {
      if (classId && !activeSession) loadSessions(classId);
    }, [classId, activeSession, loadSessions])
  );

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await loadClasses();
      if (classId) await loadSessions(classId);
    } catch (e) {
      setError(e.message);
    } finally {
      setRefreshing(false);
    }
  }

  function handleChangeClass(label) {
    const kelas = classes.find((item) => classLabel(item) === label);
    if (!kelas || kelas.id === classId) return;
    setSessions(null);
    setShowForm(false);
    setClassId(kelas.id);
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
      <ScrollView contentContainerStyle={styles.content}>
        <EmptyState
          title={error ? 'Gagal memuat kelas' : 'Belum ada kelas'}
          message={error ?? 'Buat kelas dulu agar bisa mencatat presensi siswa.'}
        />
        {!error ? <Button title="Buat Kelas" onPress={() => navigation.navigate(ROUTES.BUAT_KELAS)} /> : null}
      </ScrollView>
    );
  }

  // Satu pertemuan: tandai status setiap siswa.
  if (activeSession) {
    const counts = roster ? countAttendance(roster) : null;
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={closeSession} hitSlop={8} style={styles.back}>
          <Text style={styles.backText}>‹ Daftar pertemuan</Text>
        </Pressable>

        <Text style={styles.title}>Pertemuan ke-{activeSession.meeting_number}</Text>
        <Text style={styles.subtitle}>
          {formatSessionDate(activeSession.session_date)}
          {activeSession.topic ? ` · ${activeSession.topic}` : ''}
        </Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {roster === null && !error ? <ActivityIndicator color={colors.primary} style={styles.spinner} /> : null}

        {roster?.length === 0 ? (
          <EmptyState title="Belum ada siswa" message="Bagikan kode kelas agar siswa bisa bergabung." />
        ) : null}

        {roster?.length ? (
          <>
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

            <Button title="Tandai semua hadir" variant="secondary" onPress={markAllPresent} style={styles.gap} />

            {roster.map((row) => (
              <View key={row.student.id} style={styles.row}>
                <Pressable
                  style={styles.rowInfo}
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
                    {row.student.nis ? `NIS ${row.student.nis}` : 'NIS -'}
                    {row.isSaved ? '' : ' · belum disimpan'}
                  </Text>
                </Pressable>
                <View style={styles.pills}>
                  {ATTENDANCE_STATUSES.map((status) => {
                    const selected = row.status === status.value;
                    const tone = STATUS_STYLE[status.value];
                    return (
                      <Pressable
                        key={status.value}
                        onPress={() => setStatus(row.student.id, status.value)}
                        accessibilityRole="button"
                        accessibilityLabel={`${status.label}: ${row.student.full_name}`}
                        accessibilityState={{ selected }}
                        style={[styles.pill, selected && tone.box]}
                      >
                        <Text style={[styles.pillText, selected && { color: tone.text }]}>{status.short}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}

            {notice ? <InfoBox tone="mint" title="Tersimpan" message={notice} style={styles.gap} /> : null}
            <Button title="Simpan Presensi" onPress={handleSave} loading={saving} style={styles.saveButton} />
          </>
        ) : null}

        <Button title="Hapus pertemuan ini" variant="outline" onPress={handleDelete} />
      </ScrollView>
    );
  }

  // Daftar pertemuan satu kelas.
  const currentClass = classes.find((kelas) => kelas.id === classId);
  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
    >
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

      {showForm ? (
        <Card>
          <Text style={styles.cardTitle}>Pertemuan baru</Text>
          <Text style={styles.meta}>Tanggal: {formatSessionDate(todayDateString())}</Text>
          <View style={styles.formGap} />
          <AppTextInput
            label="Pertemuan ke-"
            value={meetingNumber}
            onChangeText={setMeetingNumber}
            keyboardType="number-pad"
          />
          <AppTextInput
            label="Topik (opsional)"
            placeholder="Contoh: Pengenalan Jaringan"
            value={topic}
            onChangeText={setTopic}
          />
          {formError ? <Text style={styles.error}>{formError}</Text> : null}
          <Button title="Mulai Presensi" onPress={handleCreate} loading={creating} style={styles.gap} />
          <Button title="Batal" variant="outline" onPress={() => setShowForm(false)} />
        </Card>
      ) : (
        <Button title="+ Pertemuan baru" onPress={openForm} style={styles.newButton} />
      )}

      {sessions === null && !error ? <ActivityIndicator color={colors.primary} style={styles.spinner} /> : null}

      {sessions?.length === 0 ? (
        <EmptyState title="Belum ada pertemuan" message="Tekan “+ Pertemuan baru” untuk mulai mencatat presensi." />
      ) : null}

      {sessions?.map((session) => (
        <Card key={session.id} onPress={() => openSession(session)}>
          <Text style={styles.cardTitle}>Pertemuan ke-{session.meeting_number}</Text>
          <Text style={styles.meta}>
            {formatSessionDate(session.session_date)}
            {session.topic ? ` · ${session.topic}` : ''}
          </Text>
          <Text style={styles.counts}>
            {session.counts.total
              ? ATTENDANCE_STATUSES.map((status) => `${status.short} ${session.counts[status.value]}`).join('  ·  ')
              : 'Belum dicatat'}
          </Text>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: spacing.lg, backgroundColor: colors.background },
  classOnly: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.md },
  title: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs, marginBottom: spacing.lg },
  back: { marginBottom: spacing.md },
  backText: { fontSize: fontSize.body, color: colors.primaryDark, fontWeight: '600' },
  error: { color: colors.danger, fontSize: fontSize.caption, marginBottom: spacing.md },
  spinner: { marginVertical: spacing.xl },
  gap: { marginBottom: spacing.sm },
  formGap: { height: spacing.md },
  newButton: { marginBottom: spacing.lg },
  saveButton: { marginTop: spacing.md, marginBottom: spacing.sm },

  cardTitle: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
  counts: { fontSize: fontSize.caption, color: colors.text, marginTop: spacing.sm, fontWeight: '600' },

  summary: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  summaryBox: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderWidth: 1, borderRadius: radius.md },
  summaryCount: { fontSize: fontSize.title, fontWeight: '700' },
  summaryLabel: { fontSize: fontSize.caption, color: colors.textMuted },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowInfo: { flex: 1, marginRight: spacing.sm },
  name: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  pills: { flexDirection: 'row', gap: spacing.xs },
  pill: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: { fontSize: fontSize.caption, fontWeight: '700', color: colors.textMuted },
});