// Kelola Jadwal — Guru menambah, mengubah, dan menghapus jadwal pelajaran mingguan kelasnya.
// Pemilik: PJ-1 (Annisa).
// Dibuka dari Dashboard Guru: navigation.navigate(ROUTES.KELOLA_JADWAL, { classId? })
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { AppTextInput, Button, Card, EmptyState, InfoBox, LoadingView, SelectInput } from '../../components';
import { ROUTES } from '../../navigation/routes';
import {
  DAYS,
  createSchedule,
  dayName,
  deleteSchedule,
  formatTime,
  getClassSchedules,
  parseTimeInput,
  updateSchedule,
} from '../../services/administrasi';
import { getTeachingClasses } from '../../services/kelas';
import { colors, fontSize, spacing } from '../../theme';

const EMPTY_FORM = { day: '', start: '', end: '', room: '' };

function classLabel(kelas) {
  return `${kelas.name} · ${kelas.subject}`;
}

export default function KelolaJadwalScreen({ navigation, route }) {
  // Kelas
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState(route.params?.classId ?? null);
  const [loadingClasses, setLoadingClasses] = useState(true);

  // Jadwal kelas terpilih (null = sedang dimuat)
  const [schedules, setSchedules] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Form tambah/ubah. editingId null = tambah baru.
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);

  const loadClasses = useCallback(async () => {
    const data = await getTeachingClasses();
    setClasses(data);
    setClassId((current) => (data.some((kelas) => kelas.id === current) ? current : data[0]?.id ?? null));
  }, []);

  const loadSchedules = useCallback(async (id) => {
    setError(null);
    try {
      setSchedules(await getClassSchedules(id));
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    loadClasses()
      .catch((e) => setError(e.message))
      .finally(() => setLoadingClasses(false));
  }, [loadClasses]);

  useFocusEffect(
    useCallback(() => {
      if (classId) loadSchedules(classId);
    }, [classId, loadSchedules])
  );

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await loadClasses();
      if (classId) await loadSchedules(classId);
    } catch (e) {
      setError(e.message);
    } finally {
      setRefreshing(false);
    }
  }

  function handleChangeClass(label) {
    const kelas = classes.find((item) => classLabel(item) === label);
    if (!kelas || kelas.id === classId) return;
    setSchedules(null);
    closeForm();
    setNotice(null);
    setClassId(kelas.id);
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function openNewForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setNotice(null);
    setShowForm(true);
  }

  function openEditForm(schedule) {
    setEditingId(schedule.id);
    setForm({
      day: dayName(schedule.day_of_week),
      start: formatTime(schedule.start_time),
      end: formatTime(schedule.end_time),
      room: schedule.room ?? '',
    });
    setFormErrors({});
    setNotice(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
  }

  async function handleSave() {
    const startTime = parseTimeInput(form.start);
    const endTime = parseTimeInput(form.end);
    const nextErrors = {};
    if (!form.day) nextErrors.day = 'Pilih hari.';
    if (!startTime) nextErrors.start = 'Tulis jam seperti 07.30.';
    if (!endTime) nextErrors.end = 'Tulis jam seperti 09.00.';
    if (startTime && endTime && endTime <= startTime) nextErrors.end = 'Jam selesai harus setelah jam mulai.';
    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const fields = { dayOfWeek: DAYS.indexOf(form.day) + 1, startTime, endTime, room: form.room };
    setSaving(true);
    try {
      if (editingId) {
        await updateSchedule(editingId, fields);
      } else {
        await createSchedule({ classId, ...fields });
      }
      closeForm();
      setNotice(`Jadwal ${form.day} ${formatTime(startTime)}–${formatTime(endTime)} tersimpan.`);
      await loadSchedules(classId);
    } catch (e) {
      setFormErrors({ form: e.message });
    } finally {
      setSaving(false);
    }
  }

  function handleDelete(schedule) {
    const label = `${dayName(schedule.day_of_week)} ${formatTime(schedule.start_time)}–${formatTime(schedule.end_time)}`;
    Alert.alert('Hapus jadwal?', `Jadwal ${label} akan dihapus.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteSchedule(schedule.id);
            if (editingId === schedule.id) closeForm();
            setNotice(null);
            await loadSchedules(classId);
          } catch (e) {
            setError(e.message);
          }
        },
      },
    ]);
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
          message={error ?? 'Buat kelas dulu agar bisa menyusun jadwal pelajaran.'}
        />
        {!error ? <Button title="Buat Kelas" onPress={() => navigation.navigate(ROUTES.BUAT_KELAS)} /> : null}
      </ScrollView>
    );
  }

  const currentClass = classes.find((kelas) => kelas.id === classId);
  // Kelompokkan per hari: [{ day: 1, items: [...] }, ...], hanya hari yang punya jadwal.
  const groups = DAYS.map((_, index) => ({
    day: index + 1,
    items: (schedules ?? []).filter((schedule) => schedule.day_of_week === index + 1),
  })).filter((group) => group.items.length);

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
      {notice ? <InfoBox tone="mint" title="Tersimpan" message={notice} style={styles.gapLarge} /> : null}

      {showForm ? (
        <Card>
          <Text style={styles.cardTitle}>{editingId ? 'Ubah jadwal' : 'Jadwal baru'}</Text>
          <View style={styles.formGap} />
          <SelectInput
            label="Hari"
            placeholder="Pilih hari"
            value={form.day}
            options={DAYS}
            onChange={(value) => updateField('day', value)}
            error={formErrors.day}
          />
          <View style={styles.timeRow}>
            <AppTextInput
              label="Jam mulai"
              placeholder="07.30"
              value={form.start}
              onChangeText={(value) => updateField('start', value)}
              keyboardType="numbers-and-punctuation"
              error={formErrors.start}
              style={styles.timeInput}
            />
            <AppTextInput
              label="Jam selesai"
              placeholder="09.00"
              value={form.end}
              onChangeText={(value) => updateField('end', value)}
              keyboardType="numbers-and-punctuation"
              error={formErrors.end}
              style={styles.timeInput}
            />
          </View>
          <AppTextInput
            label="Ruang (opsional)"
            placeholder="Contoh: Lab Komputer 2"
            value={form.room}
            onChangeText={(value) => updateField('room', value)}
          />
          {formErrors.form ? <Text style={styles.error}>{formErrors.form}</Text> : null}
          <Button title="Simpan Jadwal" onPress={handleSave} loading={saving} style={styles.gap} />
          <Button title="Batal" variant="outline" onPress={closeForm} />
        </Card>
      ) : (
        <Button title="+ Tambah jadwal" onPress={openNewForm} style={styles.gapLarge} />
      )}

      {schedules === null && !error ? <ActivityIndicator color={colors.primary} style={styles.spinner} /> : null}

      {schedules?.length === 0 ? (
        <EmptyState title="Belum ada jadwal" message="Tekan “+ Tambah jadwal” untuk menyusun jadwal mingguan kelas ini." />
      ) : null}

      {groups.map((group) => (
        <View key={group.day} style={styles.group}>
          <Text style={styles.dayTitle}>{dayName(group.day)}</Text>
          {group.items.map((schedule) => (
            <Card key={schedule.id} style={styles.scheduleCard}>
              <View style={styles.scheduleInfo}>
                <Text style={styles.time}>
                  {formatTime(schedule.start_time)}–{formatTime(schedule.end_time)}
                </Text>
                <Text style={styles.meta}>{schedule.room ? `Ruang: ${schedule.room}` : 'Ruang belum diisi'}</Text>
              </View>
              <Pressable onPress={() => openEditForm(schedule)} hitSlop={8} style={styles.action}>
                <Text style={styles.actionText}>Ubah</Text>
              </Pressable>
              <Pressable onPress={() => handleDelete(schedule)} hitSlop={8} style={styles.action}>
                <Text style={[styles.actionText, styles.actionDanger]}>Hapus</Text>
              </Pressable>
            </Card>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: spacing.lg, backgroundColor: colors.background },
  classOnly: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.md },
  error: { color: colors.danger, fontSize: fontSize.caption, marginBottom: spacing.md },
  spinner: { marginVertical: spacing.xl },
  gap: { marginBottom: spacing.sm },
  gapLarge: { marginBottom: spacing.lg },
  formGap: { height: spacing.md },

  cardTitle: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.text },
  timeRow: { flexDirection: 'row', gap: spacing.sm },
  timeInput: { flex: 1 },

  group: { marginBottom: spacing.sm },
  dayTitle: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.sm },
  scheduleCard: { flexDirection: 'row', alignItems: 'center' },
  scheduleInfo: { flex: 1 },
  time: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
  action: { marginLeft: spacing.md },
  actionText: { fontSize: fontSize.body, fontWeight: '600', color: colors.primaryDark },
  actionDanger: { color: colors.danger },
});