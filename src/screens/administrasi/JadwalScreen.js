// Jadwal Pelajaran — Siswa melihat jadwal pelajaran mingguan dari semua kelas yang diikutinya.
// Pemilik: PJ-1 (Annisa).
// Dibuka dari Dashboard Siswa: navigation.navigate(ROUTES.JADWAL)
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Card, EmptyState, LoadingView } from '../../components';
import { DAYS, dayName, formatTime, getMySchedules, todayDayOfWeek } from '../../services/administrasi';
import { colors, fontSize, radius, spacing } from '../../theme';

export default function JadwalScreen() {
  const today = todayDayOfWeek();
  const [selectedDay, setSelectedDay] = useState(today);
  const [schedules, setSchedules] = useState(null); // null = sedang dimuat
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setSchedules(await getMySchedules());
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function handleRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  if (schedules === null && !error) return <LoadingView />;

  const all = schedules ?? [];
  const countByDay = DAYS.map((_, index) => all.filter((item) => item.day_of_week === index + 1).length);
  const items = all.filter((item) => item.day_of_week === selectedDay);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
    >
      <Text style={styles.title}>Jadwal Pelajaran</Text>
      <Text style={styles.subtitle}>Jadwal mingguan dari semua kelas yang kamu ikuti.</Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {/* Pilihan hari: Sen–Min. Titik kecil = ada jadwal di hari itu. */}
      <View style={styles.days}>
        {DAYS.map((day, index) => {
          const value = index + 1;
          const selected = value === selectedDay;
          return (
            <Pressable
              key={day}
              onPress={() => setSelectedDay(value)}
              accessibilityRole="button"
              accessibilityLabel={`${day}${value === today ? ', hari ini' : ''}, ${countByDay[index]} jadwal`}
              accessibilityState={{ selected }}
              style={[styles.dayChip, selected && styles.dayChipSelected]}
            >
              <Text style={[styles.dayText, selected && styles.dayTextSelected]}>{day.slice(0, 3)}</Text>
              <View
                style={[
                  styles.dot,
                  countByDay[index] ? (selected ? styles.dotOnSelected : styles.dotOn) : null,
                ]}
              />
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.sectionTitle}>
        {dayName(selectedDay)}
        {selectedDay === today ? ' · Hari ini' : ''}
      </Text>

      {!error && items.length === 0 ? (
        <EmptyState
          title={all.length ? 'Tidak ada pelajaran' : 'Belum ada jadwal'}
          message={
            all.length
              ? `Tidak ada jadwal di hari ${dayName(selectedDay)}.`
              : 'Jadwal muncul setelah guru menyusunnya di kelas yang kamu ikuti.'
          }
        />
      ) : null}

      {items.map((item) => (
        <Card key={item.id} style={styles.card}>
          <View style={styles.timeBox}>
            <Text style={styles.timeStart}>{formatTime(item.start_time)}</Text>
            <Text style={styles.timeEnd}>{formatTime(item.end_time)}</Text>
          </View>
          <View style={styles.info}>
            <Text style={styles.subject}>{item.class?.subject ?? 'Mata pelajaran'}</Text>
            <Text style={styles.meta}>{item.class?.name}</Text>
            <Text style={styles.meta}>
              {[item.class?.teacher?.full_name, item.room].filter(Boolean).join(' · ') || ' '}
            </Text>
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: spacing.lg, backgroundColor: colors.background },
  title: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs, marginBottom: spacing.lg },
  error: { color: colors.danger, fontSize: fontSize.caption, marginBottom: spacing.md },
  sectionTitle: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.sm },

  days: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.lg },
  dayChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    backgroundColor: colors.background,
  },
  dayChipSelected: { backgroundColor: colors.dark, borderColor: colors.dark },
  dayText: { fontSize: fontSize.caption, fontWeight: '600', color: colors.text },
  dayTextSelected: { color: colors.background },
  dot: { width: 5, height: 5, borderRadius: radius.pill, marginTop: spacing.xs, backgroundColor: 'transparent' },
  dotOn: { backgroundColor: colors.primary },
  dotOnSelected: { backgroundColor: colors.background },

  card: { flexDirection: 'row', alignItems: 'center' },
  timeBox: {
    width: 64,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    marginRight: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.lavender,
  },
  timeStart: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.primaryDark },
  timeEnd: { fontSize: fontSize.caption, color: colors.textMuted },
  info: { flex: 1 },
  subject: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
});