// Beranda Guru — Tabel 2.1 no. 16 — ringkasan kelas, tugas yang perlu dinilai, kehadiran,
// jadwal mengajar hari ini, dan pintasan administrasi.
// Pemilik: PJ-1 (Annisa).
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, LoadingView } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import {
  ATTENDANCE_STATUSES,
  formatDateTime,
  formatSessionDate,
  formatTime,
  getMySchedules,
  todayDayOfWeek,
} from '../../services/administrasi';
import { getTeachingClassesWithCounts } from '../../services/kelas';
import { getTeacherOverview } from '../../services/progres';
import { colors, fontSize, radius, spacing } from '../../theme';

const SHORTCUTS = [
  { label: 'Kelola Jadwal', icon: 'calendar-outline', route: ROUTES.KELOLA_JADWAL },
  { label: 'Buat Pengumuman', icon: 'megaphone-outline', route: ROUTES.BUAT_PENGUMUMAN },
  { label: 'Pengumuman', icon: 'notifications-outline', route: ROUTES.PENGUMUMAN },
  { label: 'Rekap Kelas', icon: 'document-text-outline', route: ROUTES.REKAP },
  { label: 'Pustaka Materi', icon: 'library-outline', route: ROUTES.PUSTAKA },
];

function greeting(now = new Date()) {
  const hour = now.getHours();
  if (hour < 11) return 'Selamat pagi';
  if (hour < 15) return 'Selamat siang';
  if (hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}

function SectionHeader({ title, actionLabel, onAction }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {onAction ? (
        <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button">
          <Text style={styles.link}>{actionLabel ?? 'Lihat semua'}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function StatBox({ label, value, tone }) {
  return (
    <View style={[styles.stat, tone]}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function DashboardGuruScreen({ navigation }) {
  const { profile } = useAuth();
  const [data, setData] = useState(null); // { classes, overview, todaySchedules }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [classes, overview, schedules] = await Promise.all([
        getTeachingClassesWithCounts(),
        getTeacherOverview(),
        getMySchedules(),
      ]);
      const today = todayDayOfWeek();
      setData({ classes, overview, todaySchedules: schedules.filter((item) => item.day_of_week === today) });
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

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
    >
      {/* Sapaan + tombol profil */}
      <View style={styles.hero}>
        <View style={styles.heroText}>
          <Text style={styles.greeting}>{greeting()},</Text>
          <Text style={styles.name} numberOfLines={1}>
            {firstName} 👋
          </Text>
          <Text style={styles.date}>
            {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </Text>
        </View>
        <Pressable
          onPress={() => navigation.navigate(ROUTES.PROFIL)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Buka profil"
        >
          <Ionicons name="person-circle-outline" size={40} color={colors.primaryDark} />
        </Pressable>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {data && classes.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Text style={styles.cardTitle}>Kamu belum punya kelas</Text>
          <Text style={styles.meta}>Buat kelas, lalu bagikan kodenya agar siswa bisa bergabung.</Text>
          <Button title="Buat Kelas" onPress={() => navigation.navigate(ROUTES.BUAT_KELAS)} style={styles.topGap} />
        </Card>
      ) : null}

      {/* Ringkasan */}
      {data ? (
        <View style={styles.stats}>
          <StatBox label="Kelas" value={classes.length} tone={styles.statLavender} />
          <StatBox label="Siswa" value={totalStudents} tone={styles.statMint} />
          <StatBox label="Perlu dinilai" value={toGrade.length} tone={toGrade.length ? styles.statCream : styles.statNeutral} />
        </View>
      ) : null}

      {/* Pintasan */}
      <View style={styles.shortcuts}>
        {SHORTCUTS.map((item) => (
          <Pressable
            key={item.route}
            onPress={() => navigation.navigate(item.route)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}
          >
            <Ionicons name={item.icon} size={22} color={colors.primaryDark} />
            <Text style={styles.shortcutLabel}>{item.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* Perlu dinilai */}
      <SectionHeader
        title="Perlu dinilai"
        onAction={toGrade.length ? () => navigation.navigate(ROUTES.PILIH_TUGAS_PENILAIAN) : null}
      />
      {toGrade.length ? (
        toGrade.slice(0, 3).map((item) => (
          <Card
            key={item.id}
            style={styles.row}
            onPress={() => navigation.navigate(ROUTES.DETAIL_PENILAIAN, { submissionId: item.id })}
          >
            <View style={styles.rowInfo}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {item.student?.full_name}
              </Text>
              <Text style={styles.meta} numberOfLines={1}>
                {item.assignment?.title} · {item.assignment?.class?.name}
              </Text>
              <Text style={styles.meta}>Dikumpulkan {formatDateTime(item.submitted_at)}</Text>
            </View>
            <Text style={styles.link}>Nilai ›</Text>
          </Card>
        ))
      ) : (
        <Text style={styles.emptyText}>Semua pengumpulan sudah dinilai. 🎉</Text>
      )}

      {/* Presensi terakhir */}
      <SectionHeader title="Presensi terakhir" actionLabel="Catat presensi" onAction={() => navigation.navigate(ROUTES.PRESENSI)} />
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
            {ATTENDANCE_STATUSES.map((status) => (
              <View key={status.value} style={styles.attendanceItem}>
                <Text style={styles.attendanceCount}>{session.counts[status.value]}</Text>
                <Text style={styles.meta}>{status.label}</Text>
              </View>
            ))}
          </View>
        </Card>
      ) : (
        <Text style={styles.emptyText}>Belum ada pertemuan yang dicatat.</Text>
      )}

      {/* Jadwal mengajar hari ini */}
      <SectionHeader title="Jadwal mengajar hari ini" onAction={() => navigation.navigate(ROUTES.KELOLA_JADWAL)} actionLabel="Kelola" />
      {data?.todaySchedules.length ? (
        data.todaySchedules.map((item) => (
          <Card key={item.id} style={styles.row}>
            <View style={styles.timeBox}>
              <Text style={styles.timeText}>{formatTime(item.start_time)}</Text>
              <Text style={styles.timeEnd}>{formatTime(item.end_time)}</Text>
            </View>
            <View style={styles.rowInfo}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {item.class?.name}
              </Text>
              <Text style={styles.meta} numberOfLines={1}>
                {[item.class?.subject, item.room].filter(Boolean).join(' · ')}
              </Text>
            </View>
          </Card>
        ))
      ) : (
        <Text style={styles.emptyText}>Tidak ada jadwal mengajar hari ini.</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: spacing.lg, backgroundColor: colors.background },
  error: { color: colors.danger, fontSize: fontSize.caption, marginBottom: spacing.md },
  topGap: { marginTop: spacing.md },
  pressed: { opacity: 0.6 },

  hero: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.lg },
  heroText: { flex: 1 },
  greeting: { fontSize: fontSize.body, color: colors.textMuted },
  name: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  date: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: spacing.xs },

  stats: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  stat: { flex: 1, borderRadius: radius.md, borderWidth: 1, padding: spacing.md, alignItems: 'center' },
  statLavender: { backgroundColor: colors.lavender, borderColor: colors.lavenderBorder },
  statMint: { backgroundColor: colors.mint, borderColor: colors.mintBorder },
  statCream: { backgroundColor: colors.cream, borderColor: colors.creamBorder },
  statNeutral: { backgroundColor: colors.surface, borderColor: colors.border },
  statValue: { fontSize: fontSize.title, fontWeight: '700', color: colors.text },
  statLabel: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2, textAlign: 'center' },

  shortcuts: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  shortcut: {
    width: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    backgroundColor: colors.background,
  },
  shortcutLabel: { flexShrink: 1, fontSize: fontSize.caption, fontWeight: '700', color: colors.text },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  sectionTitle: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.text },
  link: { fontSize: fontSize.caption, fontWeight: '700', color: colors.primaryDark },
  emptyText: { fontSize: fontSize.body, color: colors.textMuted, marginBottom: spacing.sm },

  emptyCard: { backgroundColor: colors.lavender, borderColor: colors.lavenderBorder },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowInfo: { flex: 1, marginRight: spacing.sm },
  cardTitle: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },

  attendanceRow: { flexDirection: 'row', marginTop: spacing.md },
  attendanceItem: { flex: 1, alignItems: 'center' },
  attendanceCount: { fontSize: fontSize.title, fontWeight: '700', color: colors.text },

  timeBox: {
    width: 56,
    alignItems: 'center',
    paddingVertical: spacing.xs,
    marginRight: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.lavender,
  },
  timeText: { fontSize: fontSize.body, fontWeight: '700', color: colors.primaryDark },
  timeEnd: { fontSize: fontSize.caption, color: colors.textMuted },
});