// Jadwal Pelajaran — Siswa melihat jadwal pelajaran mingguan dari semua kelas yang diikutinya.
// Pemilik: PJ-1 (Annisa).
// Dibuka dari Beranda Siswa: navigation.navigate(ROUTES.JADWAL)
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { EmptyState, InfoBox, LoadingView, ScheduleItem, Screen, ScreenHeader } from '../../components';
import { DAYS, dayName, getMySchedules, todayDayOfWeek } from '../../services/administrasi';
import { colors, fonts, fontSize, gradients, radius, shadow, spacing } from '../../theme';

export default function JadwalScreen() {
  const today = todayDayOfWeek();
  const [selectedDay, setSelectedDay] = useState(today);
  const [schedules, setSchedules] = useState(null); // null = sedang dimuat
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setSchedules(await getMySchedules());
      setError(null);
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
    <Screen edges={['bottom']} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <ScreenHeader subtitle="Jadwal mingguan dari semua kelas yang kamu ikuti." style={styles.intro} />

      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      {/* Pilihan hari: Sen–Min. Titik kecil = ada jadwal di hari itu. */}
      <View style={styles.days}>
        {DAYS.map((day, index) => {
          const value = index + 1;
          const selected = value === selectedDay;
          const isToday = value === today;
          const content = (
            <>
              <Text style={[styles.dayText, selected && styles.dayTextSelected]}>{day.slice(0, 3)}</Text>
              <View
                style={[
                  styles.dot,
                  countByDay[index] ? (selected ? styles.dotOnSelected : styles.dotOn) : null,
                ]}
              />
            </>
          );
          return (
            <Pressable
              key={day}
              onPress={() => setSelectedDay(value)}
              accessibilityRole="button"
              accessibilityLabel={`${day}${isToday ? ', hari ini' : ''}, ${countByDay[index]} jadwal`}
              accessibilityState={{ selected }}
              style={styles.dayShell}
            >
              {selected ? (
                <LinearGradient colors={gradients.violet} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.dayChip}>
                  {content}
                </LinearGradient>
              ) : (
                <View style={[styles.dayChip, styles.dayChipIdle, isToday && styles.dayChipToday]}>{content}</View>
              )}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.dayHeader}>
        <Text style={styles.dayTitle}>{dayName(selectedDay)}</Text>
        {selectedDay === today ? (
          <View style={styles.todayPill}>
            <Text style={styles.todayText}>Hari ini</Text>
          </View>
        ) : null}
        <Text style={styles.dayCount}>{items.length} pelajaran</Text>
      </View>

      {!error && items.length === 0 ? (
        <EmptyState
          title={all.length ? 'Tidak ada pelajaran' : 'Belum ada jadwal'}
          message={
            all.length
              ? `Tidak ada jadwal di hari ${dayName(selectedDay)}. Waktunya istirahat!`
              : 'Jadwal muncul setelah guru menyusunnya di kelas yang kamu ikuti.'
          }
          mood={all.length ? 'happy' : 'think'}
        />
      ) : null}

      {items.map((item, index) => (
        <ScheduleItem
          key={item.id}
          start={item.start_time}
          end={item.end_time}
          title={item.class?.subject ?? 'Mata pelajaran'}
          meta={[item.class?.name, item.class?.teacher?.full_name, item.room].filter(Boolean).join(' · ')}
          toneKey={item.class?.subject}
          isToday={selectedDay === today}
          last={index === items.length - 1}
        />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { marginBottom: spacing.md },
  gap: { marginBottom: spacing.md },

  days: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.lg },
  dayShell: { flex: 1 },
  dayChip: { alignItems: 'center', paddingVertical: spacing.sm + 2, borderRadius: radius.md },
  dayChipIdle: { backgroundColor: colors.white, borderWidth: 1, borderColor: '#F1ECFB', ...shadow.soft, shadowOpacity: 0.06 },
  dayChipToday: { borderColor: colors.primary, borderWidth: 1.5 },
  dayText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption, color: colors.text },
  dayTextSelected: { color: colors.white },
  dot: { width: 5, height: 5, borderRadius: radius.pill, marginTop: spacing.xs, backgroundColor: 'transparent' },
  dotOn: { backgroundColor: colors.primary },
  dotOnSelected: { backgroundColor: colors.white },

  dayHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  dayTitle: { fontFamily: fonts.black, fontSize: fontSize.title, color: colors.text },
  todayPill: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: colors.rose },
  todayText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, color: '#C2306B' },
  dayCount: { flex: 1, textAlign: 'right', fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted },
});