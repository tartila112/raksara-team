// Beranda Siswa — Tabel 2.1 no. 5 — sapaan, progres belajar, hari aktif, pintasan, jadwal hari ini,
// tugas mendekati tenggat, dan pengumuman terbaru.
// Pemilik: PJ-1 (Annisa).
import { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  Badge,
  Button,
  Card,
  EmptyNote,
  HomeHero,
  HeroChip,
  InfoBox,
  LoadingView,
  ProgressRing,
  QuickActions,
  ScheduleItem,
  Screen,
  SectionHeader,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { formatDateTime, getAnnouncements, getMySchedules, todayDayOfWeek } from '../../services/administrasi';
import { getStudyActivity } from '../../services/aktivitas';
import { getJoinedClasses } from '../../services/kelas';
import { getStudentOverview, upcomingAssignments } from '../../services/progres';
import { colors, fonts, fontSize, gradients, radius, spacing } from '../../theme';
import { toneFor } from '../../theme/tones';

// Tenggat → 'Kamis, 23 Okt · 23.59' dan sisa waktunya ('Hari ini', 'Besok', '3 hari lagi').
function formatDeadline(isoString) {
  const deadline = new Date(isoString);
  const day = deadline.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' });
  const time = `${String(deadline.getHours()).padStart(2, '0')}.${String(deadline.getMinutes()).padStart(2, '0')}`;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfDeadline = new Date(deadline);
  startOfDeadline.setHours(0, 0, 0, 0);
  const days = Math.round((startOfDeadline - startOfToday) / 86400000);
  const remaining = days <= 0 ? 'Hari ini' : days === 1 ? 'Besok' : `${days} hari lagi`;
  return { label: `${day} · ${time}`, remaining, urgent: days <= 1 };
}

function MiniStat({ icon, label, value }) {
  return (
    <View style={styles.miniStat}>
      <View style={styles.miniIcon}>
        <Ionicons name={icon} size={14} color={colors.primary} />
      </View>
      <View style={styles.miniText}>
        <Text style={styles.miniValue}>{value}</Text>
        <Text style={styles.miniLabel}>{label}</Text>
      </View>
    </View>
  );
}

// 7 bulatan hari: terisi gradasi jika hari itu ada aktivitas belajar.
function WeekDots({ week }) {
  return (
    <View style={styles.week}>
      {week.map((day) => (
        <View key={day.key} style={styles.dayCol}>
          {day.active ? (
            <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.dayDot}>
              <Ionicons name="checkmark" size={14} color={colors.white} />
            </LinearGradient>
          ) : (
            <View style={[styles.dayDot, styles.dayDotEmpty, day.isToday && styles.dayDotToday]} />
          )}
          <Text style={[styles.dayLabel, day.isToday && styles.dayLabelToday]}>{day.label}</Text>
        </View>
      ))}
    </View>
  );
}

export default function DashboardSiswaScreen({ navigation }) {
  const { profile } = useAuth();
  const [data, setData] = useState(null); // { classes, overview, todaySchedules, announcements, activity }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [classes, overview, schedules, announcements, activity] = await Promise.all([
        getJoinedClasses(),
        getStudentOverview(),
        getMySchedules(),
        getAnnouncements({ limit: 2 }),
        getStudyActivity().catch(() => null),
      ]);
      const today = todayDayOfWeek();
      setData({
        classes,
        overview,
        todaySchedules: schedules.filter((item) => item.day_of_week === today),
        announcements,
        activity,
      });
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

  const firstName = profile?.full_name?.split(' ')[0] ?? 'Siswa';
  const overview = data?.overview;
  const activity = data?.activity;
  const upcoming = overview ? upcomingAssignments(overview, 3) : [];
  const pendingCount = overview ? overview.assignments.filter((item) => item.status === 'belum').length : 0;
  const percentText = (value) => (value === null || value === undefined ? '-' : `${value}%`);

  const quickActions = [
    { key: 'jadwal', label: 'Jadwal', icon: 'calendar', tone: 'sky', onPress: () => navigation.navigate(ROUTES.JADWAL) },
    { key: 'pengumuman', label: 'Pengumuman', icon: 'megaphone', tone: 'peach', onPress: () => navigation.navigate(ROUTES.PENGUMUMAN) },
    { key: 'pustaka', label: 'Pustaka', icon: 'library', tone: 'lavender', onPress: () => navigation.navigate(ROUTES.PUSTAKA) },
    { key: 'gabung', label: 'Gabung Kelas', icon: 'add-circle', tone: 'mint', onPress: () => navigation.navigate(ROUTES.GABUNG_KELAS) },
  ];

  return (
    <Screen edges={['top']} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <HomeHero name={firstName} mood="happy">
        {data?.todaySchedules.length ? <HeroChip label={`${data.todaySchedules.length} pelajaran hari ini`} /> : null}
        {pendingCount ? <HeroChip label={`${pendingCount} tugas belum dikumpulkan`} /> : null}
      </HomeHero>

      {error ? <InfoBox tone="rose" message={error} style={styles.topGap} /> : null}

      {data && data.classes.length === 0 ? (
        <Card style={styles.topGap}>
          <Text style={styles.cardTitle}>Kamu belum bergabung ke kelas</Text>
          <Text style={styles.meta}>Minta kode kelas ke gurumu, lalu gabung untuk mulai belajar.</Text>
          <Button
            title="Gabung Kelas"
            icon="arrow-forward"
            onPress={() => navigation.navigate(ROUTES.GABUNG_KELAS)}
            style={styles.topGap}
          />
        </Card>
      ) : null}

      {/* Progres belajar */}
      {overview ? (
        <Card onPress={() => navigation.navigate(ROUTES.PROGRES)} style={[styles.progressCard, styles.topGap]}>
          <ProgressRing value={(overview.materials.percent ?? 0) / 100} size={92} stroke={10}>
            <Text style={styles.ringValue}>{percentText(overview.materials.percent)}</Text>
            <Text style={styles.ringLabel}>materi</Text>
          </ProgressRing>
          <View style={styles.progressInfo}>
            <Text style={styles.cardTitle}>Progres belajarmu</Text>
            <Text style={styles.meta}>
              {overview.materials.completed} dari {overview.materials.total} materi selesai
            </Text>
            <View style={styles.miniRow}>
              <MiniStat icon="trophy" label="Rata-rata" value={overview.averageScore ?? '-'} />
              <MiniStat icon="checkmark-done" label="Hadir" value={percentText(overview.attendance.percent)} />
            </View>
          </View>
        </Card>
      ) : null}

      {/* Hari aktif belajar */}
      {activity ? (
        <Card>
          <View style={styles.streakHead}>
            <View style={styles.streakBadge}>
              <Ionicons name="flame" size={18} color={colors.orange} />
            </View>
            <View style={styles.progressInfo}>
              <Text style={styles.cardTitle}>
                {activity.streak ? `${activity.streak} hari belajar berturut-turut` : 'Yuk mulai rangkaian belajarmu'}
              </Text>
              <Text style={styles.meta}>
                {activity.activeToday
                  ? 'Hari ini sudah belajar. Mantap!'
                  : 'Tandai materi atau kumpulkan tugas hari ini.'}
              </Text>
            </View>
          </View>
          <WeekDots week={activity.week} />
        </Card>
      ) : null}

      <QuickActions items={quickActions} style={styles.quick} />

      {/* Jadwal hari ini */}
      <SectionHeader title="Jadwal hari ini" onAction={() => navigation.navigate(ROUTES.JADWAL)} />
      {data?.todaySchedules.length ? (
        data.todaySchedules.map((item, index) => (
          <ScheduleItem
            key={item.id}
            start={item.start_time}
            end={item.end_time}
            title={item.class?.subject}
            meta={[item.class?.name, item.room].filter(Boolean).join(' · ')}
            toneKey={item.class?.subject}
            last={index === data.todaySchedules.length - 1}
          />
        ))
      ) : (
        <EmptyNote icon="sunny-outline" message="Tidak ada pelajaran hari ini." />
      )}

      {/* Tugas mendekati tenggat */}
      <SectionHeader title="Tugas mendekati tenggat" onAction={() => navigation.navigate(ROUTES.DAFTAR_TUGAS)} />
      {upcoming.length ? (
        upcoming.map((item) => {
          const deadline = formatDeadline(item.deadline);
          const tone = toneFor(item.class?.subject);
          return (
            <Card
              key={item.id}
              style={styles.row}
              onPress={() => navigation.navigate(ROUTES.DETAIL_TUGAS, { assignmentId: item.id })}
            >
              <View style={[styles.rowIcon, { backgroundColor: tone.bg }]}>
                <Ionicons name={item.type === 'latihan' ? 'list' : 'document-text'} size={20} color={tone.ink} />
              </View>
              <View style={styles.rowInfo}>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {item.class?.subject} · {deadline.label}
                </Text>
              </View>
              <Badge label={deadline.remaining} tone={deadline.urgent ? 'rose' : 'lavender'} />
            </Card>
          );
        })
      ) : (
        <EmptyNote icon="checkmark-circle-outline" message="Tidak ada tugas yang menunggu. Kerja bagus!" />
      )}

      {/* Pengumuman terbaru */}
      <SectionHeader title="Pengumuman terbaru" onAction={() => navigation.navigate(ROUTES.PENGUMUMAN)} />
      {data?.announcements.length ? (
        data.announcements.map((item) => (
          <Card key={item.id} style={styles.row} onPress={() => navigation.navigate(ROUTES.PENGUMUMAN)}>
            <View style={[styles.rowIcon, { backgroundColor: colors.peach }]}>
              <Ionicons name="megaphone" size={18} color="#B5541C" />
            </View>
            <View style={styles.rowInfo}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.body} numberOfLines={2}>
                {item.content}
              </Text>
              <Text style={styles.meta}>
                {item.class?.name} · {formatDateTime(item.created_at)}
              </Text>
            </View>
          </Card>
        ))
      ) : (
        <EmptyNote icon="notifications-outline" message="Belum ada pengumuman." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topGap: { marginTop: spacing.md },
  quick: { marginTop: spacing.xs },

  cardTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
  body: { fontFamily: fonts.regular, fontSize: fontSize.caption + 1, color: colors.text, marginTop: 2, lineHeight: 18 },

  progressCard: { flexDirection: 'row', alignItems: 'center' },
  progressInfo: { flex: 1, marginLeft: spacing.md },
  ringValue: { fontFamily: fonts.black, fontSize: fontSize.subtitle + 1, color: colors.text },
  ringLabel: { fontFamily: fonts.semibold, fontSize: fontSize.caption - 1, color: colors.textMuted, marginTop: -2 },
  miniRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  miniStat: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.xs + 2,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  miniIcon: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniText: { marginLeft: spacing.xs + 2 },
  miniValue: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text },
  miniLabel: { fontFamily: fonts.semibold, fontSize: 10.5, color: colors.textMuted, marginTop: -2 },

  streakHead: { flexDirection: 'row', alignItems: 'center' },
  streakBadge: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.peach,
    alignItems: 'center',
    justifyContent: 'center',
  },
  week: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.md },
  dayCol: { alignItems: 'center', flex: 1 },
  dayDot: { width: 30, height: 30, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  dayDotEmpty: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border },
  dayDotToday: { borderColor: colors.primary, borderStyle: 'dashed' },
  dayLabel: { fontFamily: fonts.bold, fontSize: 11, color: colors.textMuted, marginTop: spacing.xs },
  dayLabelToday: { color: colors.primaryDark },

  row: { flexDirection: 'row', alignItems: 'center' },
  rowIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  rowInfo: { flex: 1, marginRight: spacing.sm },
});