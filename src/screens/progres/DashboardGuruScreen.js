// Beranda Guru — sapaan, pengumpulan yang perlu dinilai, pintasan, presensi terakhir,
// dan jadwal mengajar hari ini.
// Pemilik: PJ-1 (Annisa).
import { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  Button,
  Card,
  EmptyNote,
  HomeHero,
  HeroChip,
  InfoBox,
  LoadingView,
  Mascot,
  QuickActions,
  ScheduleItem,
  Screen,
  SectionHeader,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import {
  ATTENDANCE_STATUSES,
  formatDateTime,
  formatSessionDate,
  getMySchedules,
  todayDayOfWeek,
} from '../../services/administrasi';
import { getTeachingClassesWithCounts } from '../../services/kelas';
import { getTeacherOverview } from '../../services/progres';
import { colors, fonts, fontSize, radius, shadow, spacing } from '../../theme';
import { ATTENDANCE_TONES } from '../../theme/tones';

// "Annisa Fitriani" → "AF"
function initials(name) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  return parts.length ? (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase() : '?';
}

export default function DashboardGuruScreen({ navigation }) {
  const { profile } = useAuth();
  const [data, setData] = useState(null); // { classes, overview, todaySchedules }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [classes, overview, schedules] = await Promise.all([
        getTeachingClassesWithCounts(),
        getTeacherOverview(),
        getMySchedules(),
      ]);
      const today = todayDayOfWeek();
      setData({ classes, overview, todaySchedules: schedules.filter((item) => item.day_of_week === today) });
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

  if (!data && !error) return <LoadingView />;

  const firstName = profile?.full_name?.split(' ')[0] ?? 'Guru';
  const classes = data?.classes ?? [];
  const totalStudents = classes.reduce((sum, kelas) => sum + kelas.memberCount, 0);
  const toGrade = data?.overview.toGrade ?? [];
  const session = data?.overview.latestSession;

  const quickActions = [
    { key: 'presensi', label: 'Catat Presensi', icon: 'checkbox', tone: 'mint', onPress: () => navigation.navigate(ROUTES.PRESENSI) },
    { key: 'jadwal', label: 'Kelola Jadwal', icon: 'calendar', tone: 'sky', onPress: () => navigation.navigate(ROUTES.KELOLA_JADWAL) },
    { key: 'buat-pengumuman', label: 'Buat Pengumuman', icon: 'megaphone', tone: 'peach', onPress: () => navigation.navigate(ROUTES.BUAT_PENGUMUMAN) },
    { key: 'pengumuman', label: 'Pengumuman', icon: 'notifications', tone: 'rose', onPress: () => navigation.navigate(ROUTES.PENGUMUMAN) },
    { key: 'rekap', label: 'Rekap Kelas', icon: 'bar-chart', tone: 'lavender', onPress: () => navigation.navigate(ROUTES.REKAP) },
    { key: 'pustaka', label: 'Pustaka Materi', icon: 'library', tone: 'cream', onPress: () => navigation.navigate(ROUTES.PUSTAKA) },
  ];

  return (
    <Screen edges={['top']} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <HomeHero name={firstName} mood="wink">
        <HeroChip label={`${classes.length} kelas`} />
        <HeroChip label={`${totalStudents} siswa`} />
        {data?.todaySchedules.length ? <HeroChip label={`${data.todaySchedules.length} jadwal hari ini`} /> : null}
      </HomeHero>

      {error ? <InfoBox tone="rose" message={error} style={styles.topGap} /> : null}

      {data && classes.length === 0 ? (
        <Card style={styles.topGap}>
          <Text style={styles.cardTitle}>Kamu belum punya kelas</Text>
          <Text style={styles.meta}>Buat kelas, lalu bagikan kodenya agar siswa bisa bergabung.</Text>
          <Button
            title="Buat Kelas"
            icon="arrow-forward"
            onPress={() => navigation.navigate(ROUTES.BUAT_KELAS)}
            style={styles.topGap}
          />
        </Card>
      ) : null}

      {/* Perlu dinilai — dibuat menonjol karena paling sering ditunggu siswa */}
      {data ? (
        toGrade.length ? (
          <LinearGradient
            colors={['#FFF1DE', '#FFE4EF']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.gradeCard, styles.topGap]}
          >
            <View style={styles.gradeHead}>
              <View style={styles.gradeCount}>
                <Text style={styles.gradeNumber}>{toGrade.length}</Text>
              </View>
              <View style={styles.gradeText}>
                <Text style={styles.gradeTitle}>Pengumpulan perlu dinilai</Text>
                <Text style={styles.meta}>Siswa menunggu nilai dan umpan balikmu.</Text>
              </View>
            </View>

            {toGrade.slice(0, 3).map((item) => (
              <Card
                key={item.id}
                style={styles.gradeRow}
                onPress={() => navigation.navigate(ROUTES.DETAIL_PENILAIAN, { submissionId: item.id })}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{initials(item.student?.full_name)}</Text>
                </View>
                <View style={styles.rowInfo}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {item.student?.full_name}
                  </Text>
                  <Text style={styles.meta} numberOfLines={1}>
                    {item.assignment?.title} · {item.assignment?.class?.name}
                  </Text>
                  <Text style={styles.metaSmall}>Dikumpulkan {formatDateTime(item.submitted_at)}</Text>
                </View>
                <View style={styles.gradeGo}>
                  <Ionicons name="create-outline" size={16} color={colors.white} />
                </View>
              </Card>
            ))}

            <Button
              title={toGrade.length > 3 ? `Lihat semua (${toGrade.length})` : 'Buka daftar penilaian'}
              variant="secondary"
              icon="arrow-forward"
              onPress={() => navigation.navigate(ROUTES.PILIH_TUGAS_PENILAIAN)}
              style={styles.gradeButton}
            />
          </LinearGradient>
        ) : (
          <Card style={[styles.allDone, styles.topGap]}>
            <Mascot size={64} mood="celebrate" animated={false} />
            <View style={styles.rowInfo}>
              <Text style={styles.cardTitle}>Semua pengumpulan sudah dinilai</Text>
              <Text style={styles.meta}>Pengumpulan baru akan muncul di sini.</Text>
            </View>
          </Card>
        )
      ) : null}

      <QuickActions items={quickActions} columns={3} style={styles.quick} />

      {/* Presensi terakhir */}
      <SectionHeader title="Presensi terakhir" actionLabel="Catat" onAction={() => navigation.navigate(ROUTES.PRESENSI)} />
      {session ? (
        <Card onPress={() => navigation.navigate(ROUTES.PRESENSI)}>
          <Text style={styles.cardTitle}>
            {session.class?.name} · Pertemuan ke-{session.meeting_number}
          </Text>
          <Text style={styles.meta}>
            {formatSessionDate(session.session_date)}
            {session.topic ? ` · ${session.topic}` : ''}
          </Text>
          <View style={styles.attendanceRow}>
            {ATTENDANCE_STATUSES.map((status) => {
              const tone = ATTENDANCE_TONES[status.value];
              return (
                <View key={status.value} style={[styles.attendanceItem, { backgroundColor: tone.bg }]}>
                  <Text style={[styles.attendanceCount, { color: tone.ink }]}>{session.counts[status.value]}</Text>
                  <Text style={[styles.attendanceLabel, { color: tone.ink }]}>{status.label}</Text>
                </View>
              );
            })}
          </View>
        </Card>
      ) : (
        <EmptyNote icon="clipboard-outline" message="Belum ada pertemuan yang dicatat." />
      )}

      {/* Jadwal mengajar hari ini */}
      <SectionHeader
        title="Jadwal mengajar hari ini"
        actionLabel="Kelola"
        onAction={() => navigation.navigate(ROUTES.KELOLA_JADWAL)}
      />
      {data?.todaySchedules.length ? (
        data.todaySchedules.map((item, index) => (
          <ScheduleItem
            key={item.id}
            start={item.start_time}
            end={item.end_time}
            title={item.class?.name}
            meta={[item.class?.subject, item.room].filter(Boolean).join(' · ')}
            toneKey={item.class?.subject}
            last={index === data.todaySchedules.length - 1}
          />
        ))
      ) : (
        <EmptyNote icon="sunny-outline" message="Tidak ada jadwal mengajar hari ini." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topGap: { marginTop: spacing.md },
  quick: { marginTop: spacing.xs },

  cardTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
  metaSmall: { fontFamily: fonts.regular, fontSize: fontSize.caption - 1, color: colors.textMuted, marginTop: 2 },
  rowInfo: { flex: 1, marginHorizontal: spacing.md },

  gradeCard: {
    borderRadius: radius.xl,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.peachBorder,
  },
  gradeHead: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  gradeCount: {
    width: 56,
    height: 56,
    borderRadius: 20,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.soft,
  },
  gradeNumber: { fontFamily: fonts.black, fontSize: fontSize.heading, color: colors.orange },
  gradeText: { flex: 1, marginLeft: spacing.md },
  gradeTitle: { fontFamily: fonts.black, fontSize: fontSize.subtitle, color: colors.text },
  gradeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm, padding: spacing.md - 4 },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption + 1, color: colors.primaryDark },
  gradeGo: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradeButton: { marginTop: spacing.xs },

  allDone: { flexDirection: 'row', alignItems: 'center', borderColor: colors.mintBorder },

  attendanceRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  attendanceItem: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.md },
  attendanceCount: { fontFamily: fonts.black, fontSize: fontSize.title },
  attendanceLabel: { fontFamily: fonts.bold, fontSize: fontSize.caption - 1 },
});