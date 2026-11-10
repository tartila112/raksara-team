// Kelola Jadwal — Guru menambah, mengubah, dan menghapus jadwal pelajaran mingguan kelasnya.
// Pemilik: PJ-1 (Annisa).
// Dibuka dari Beranda Guru: navigation.navigate(ROUTES.KELOLA_JADWAL, { classId? })
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import {
  AppTextInput,
  Button,
  Card,
  ClassPicker,
  DateTimeField,
  EmptyState,
  InfoBox,
  LoadingView,
  Screen,
  SelectInput,
} from '../../components';
import { ROUTES } from '../../navigation/routes';
import {
  DAYS,
  createSchedule,
  dayName,
  deleteSchedule,
  formatTime,
  getClassSchedules,
  updateSchedule,
} from '../../services/administrasi';
import { getTeachingClasses } from '../../services/kelas';
import { colors, fonts, fontSize, radius, spacing } from '../../theme';
import { toneFor } from '../../theme/tones';
import { playFeedback } from '../../lib/feedback';

const EMPTY_FORM = { day: '', start: null, end: null, room: '' };
const pad = (number) => String(number).padStart(2, '0');

// Date → '07:30' (format yang disimpan ke kolom time).
const toTimeString = (date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

// '07:30:00' → Date hari ini pukul 07.30 (untuk pemilih jam).
function timeToDate(time) {
  const [hours, minutes] = time.split(':').map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date;
}

const keepOrFirst = (data, current) => (data.some((kelas) => kelas.id === current) ? current : data[0]?.id ?? null);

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

  const loadSchedules = useCallback(async (id) => {
    try {
      setSchedules(await getClassSchedules(id));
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

  useFocusEffect(
    useCallback(() => {
      if (classId) loadSchedules(classId);
    }, [classId, loadSchedules])
  );

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const data = await getTeachingClasses();
      setClasses(data);
      const nextId = keepOrFirst(data, classId);
      setClassId(nextId);
      if (nextId) await loadSchedules(nextId);
    } catch (e) {
      setError(e.message);
    } finally {
      setRefreshing(false);
    }
  }

  function handleChangeClass(id) {
    setSchedules(null);
    closeForm();
    setNotice(null);
    setClassId(id);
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
      start: timeToDate(schedule.start_time),
      end: timeToDate(schedule.end_time),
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
    const startTime = form.start ? toTimeString(form.start) : null;
    const endTime = form.end ? toTimeString(form.end) : null;
    const nextErrors = {};
    if (!form.day) nextErrors.day = 'Pilih hari.';
    if (!startTime) nextErrors.start = 'Pilih jam mulai.';
    if (!endTime) nextErrors.end = 'Pilih jam selesai.';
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
      playFeedback('simpan');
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
      <Screen edges={['bottom']}>
        <EmptyState
          title={error ? 'Gagal memuat kelas' : 'Belum ada kelas'}
          message={error ?? 'Buat kelas dulu agar bisa menyusun jadwal pelajaran.'}
        />
        {!error ? <Button title="Buat Kelas" onPress={() => navigation.navigate(ROUTES.BUAT_KELAS)} /> : null}
      </Screen>
    );
  }

  const currentClass = classes.find((kelas) => kelas.id === classId);
  const tone = toneFor(currentClass?.subject);
  // Kelompokkan per hari: [{ day: 1, items: [...] }, ...], hanya hari yang punya jadwal.
  const groups = DAYS.map((_, index) => ({
    day: index + 1,
    items: (schedules ?? []).filter((schedule) => schedule.day_of_week === index + 1),
  })).filter((group) => group.items.length);

  return (
    <Screen edges={['bottom']} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <ClassPicker classes={classes} classId={classId} onChange={handleChangeClass} />

      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}
      {notice ? <InfoBox tone="mint" title="Tersimpan" message={notice} style={styles.gap} /> : null}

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
            <DateTimeField
              label="Jam mulai"
              mode="time"
              placeholder="07.30"
              value={form.start}
              onChange={(value) => updateField('start', value)}
              error={formErrors.start}
              style={styles.timeInput}
            />
            <DateTimeField
              label="Jam selesai"
              mode="time"
              placeholder="09.00"
              value={form.end}
              onChange={(value) => updateField('end', value)}
              error={formErrors.end}
              style={styles.timeInput}
            />
          </View>
          <AppTextInput
            label="Ruang (opsional)"
            icon="location-outline"
            placeholder="Contoh: Lab Komputer 2"
            value={form.room}
            onChangeText={(value) => updateField('room', value)}
          />
          {formErrors.form ? <InfoBox tone="rose" message={formErrors.form} style={styles.gap} /> : null}
          <Button title="Simpan Jadwal" icon="checkmark" onPress={handleSave} loading={saving} style={styles.gapSmall} />
          <Button title="Batal" variant="outline" onPress={closeForm} />
        </Card>
      ) : (
        <Button title="Tambah jadwal" icon="add" onPress={openNewForm} style={styles.gapLarge} />
      )}

      {schedules === null && !error ? <ActivityIndicator color={colors.primary} style={styles.spinner} /> : null}

      {schedules?.length === 0 ? (
        <EmptyState title="Belum ada jadwal" message="Tekan “Tambah jadwal” untuk menyusun jadwal mingguan kelas ini." />
      ) : null}

      {groups.map((group) => (
        <View key={group.day} style={styles.group}>
          <Text style={styles.dayTitle}>{dayName(group.day)}</Text>
          {group.items.map((schedule) => (
            <Card key={schedule.id} style={styles.scheduleCard}>
              <View style={[styles.timeBox, { backgroundColor: tone.bg }]}>
                <Text style={[styles.timeStart, { color: tone.ink }]}>{formatTime(schedule.start_time)}</Text>
                <Text style={styles.timeEnd}>{formatTime(schedule.end_time)}</Text>
              </View>
              <View style={styles.scheduleInfo}>
                <Text style={styles.scheduleTitle} numberOfLines={1}>
                  {currentClass?.subject}
                </Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {schedule.room ? schedule.room : 'Ruang belum diisi'}
                </Text>
              </View>
              <Pressable
                onPress={() => openEditForm(schedule)}
                hitSlop={8}
                style={[styles.iconButton, styles.editButton]}
                accessibilityRole="button"
                accessibilityLabel="Ubah jadwal"
              >
                <Ionicons name="create-outline" size={18} color={colors.primaryDark} />
              </Pressable>
              <Pressable
                onPress={() => handleDelete(schedule)}
                hitSlop={8}
                style={[styles.iconButton, styles.deleteButton]}
                accessibilityRole="button"
                accessibilityLabel="Hapus jadwal"
              >
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
              </Pressable>
            </Card>
          ))}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },
  gapSmall: { marginBottom: spacing.sm },
  gapLarge: { marginBottom: spacing.lg },
  formGap: { height: spacing.md },
  spinner: { marginVertical: spacing.xl },

  cardTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.subtitle, color: colors.text },
  timeRow: { flexDirection: 'row', gap: spacing.sm },
  timeInput: { flex: 1 },

  group: { marginBottom: spacing.sm },
  dayTitle: { fontFamily: fonts.black, fontSize: fontSize.subtitle, color: colors.primaryDark, marginBottom: spacing.sm },
  scheduleCard: { flexDirection: 'row', alignItems: 'center' },
  timeBox: { width: 60, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.md, marginRight: spacing.md },
  timeStart: { fontFamily: fonts.black, fontSize: fontSize.body + 1 },
  timeEnd: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted },
  scheduleInfo: { flex: 1 },
  scheduleTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.sm,
  },
  editButton: { backgroundColor: colors.lavender },
  deleteButton: { backgroundColor: colors.rose },
});