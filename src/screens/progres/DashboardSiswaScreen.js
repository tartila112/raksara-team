// Beranda Siswa — Tabel 2.1 no. 5 — ringkasan jadwal hari ini, tugas, pengumuman, dan progres.
// Pemilik: PJ-1 (Annisa).
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, LoadingView } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { formatDateTime, formatTime, getAnnouncements, getMySchedules, todayDayOfWeek } from '../../services/administrasi';
import { getJoinedClasses } from '../../services/kelas';
import { getStudentOverview, upcomingAssignments } from '../../services/progres';
import { colors, fontSize, radius, spacing } from '../../theme';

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

export default function DashboardSiswaScreen({ navigation }) {
  const { profile } = useAuth();
  const [data, setData] = useState(null); // { classes, overview, todaySchedules, announcements }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [classes, overview, schedules, announcements] = await Promise.all([
        getJoinedClasses(),
        getStudentOverview(),
        getMySchedules(),
        getAnnouncements({ limit: 2 }),
      ]);
      const today = todayDayOfWeek();
      setData({
        classes,
        overview,
        todaySchedules: schedules.filter((item) => item.day_of_week === today),
        announcements,
      });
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
  const upcoming = overview ? upcomingAssignments(overview, 3) : [];
  const percentText = (value) => (value === null || value === undefined ? '-' : `${value}%`);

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

      {data && data.classes.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Text style={styles.cardTitle}>Kamu belum bergabung ke kelas</Text>
          <Text style={styles.meta}>Minta kode kelas ke gurumu, lalu gabung untuk mulai belajar.</Text>
          <Button title="Gabung Kelas" onPress={() => navigation.navigate(ROUTES.GABUNG_KELAS)} style={styles.topGap} />
        </Card>
      ) : null}

      {/* Ringkasan progres */}
      {overview ? (
        <Pressable onPress={() => navigation.navigate(ROUTES.PROGRES)} accessibilityRole="button">
          <View style={styles.stats}>
            <StatBox label="Materi selesai" value={percentText(overview.materials.percent)} tone={styles.statLavender} />
            <StatBox label="Rata-rata nilai" value={overview.averageScore ?? '-'} tone={styles.statMint} />
            <StatBox label="Kehadiran" value={percentText(overview.attendance.percent)} tone={styles.statCream} />
          </View>
        </Pressable>
      ) : null}

      {/* Jadwal hari ini */}
      <SectionHeader title="Jadwal hari ini" onAction={() => navigation.navigate(ROUTES.JADWAL)} />
      {data?.todaySchedules.length ? (
        data.todaySchedules.map((item) => (
          <Card key={item.id} style={styles.row}>
            <View style={styles.timeBox}>
              <Text style={styles.timeText}>{formatTime(item.start_time)}</Text>
              <Text style={styles.timeEnd}>{formatTime(item.end_time)}</Text>
            </View>
            <View style={styles.rowInfo}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {item.class?.subject}
              </Text>
              <Text style={styles.meta} numberOfLines={1}>
                {[item.class?.name, item.room].filter(Boolean).join(' · ')}
              </Text>
            </View>
          </Card>
        ))
      ) : (
        <Text style={styles.emptyText}>Tidak ada pelajaran hari ini.</Text>
      )}

      {/* Tugas mendekati tenggat */}
      <SectionHeader title="Tugas mendekati tenggat" onAction={() => navigation.navigate(ROUTES.DAFTAR_TUGAS)} />
      {upcoming.length ? (
        upcoming.map((item) => {
          const deadline = formatDeadline(item.deadline);
          return (
            <Card
              key={item.id}
              style={styles.row}
              onPress={() => navigation.navigate(ROUTES.DETAIL_TUGAS, { assignmentId: item.id })}
            >
              <View style={styles.rowInfo}>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {item.class?.subject} · {deadline.label}
                </Text>
              </View>
              <View style={[styles.badge, deadline.urgent ? styles.badgeUrgent : styles.badgeNormal]}>
                <Text style={[styles.badgeText, deadline.urgent && styles.badgeTextUrgent]}>{deadline.remaining}</Text>
              </View>
            </Card>
          );
        })
      ) : (
        <Text style={styles.emptyText}>Tidak ada tugas yang menunggu. 🎉</Text>
      )}

      {/* Pengumuman terbaru */}
      <SectionHeader title="Pengumuman terbaru" onAction={() => navigation.navigate(ROUTES.PENGUMUMAN)} />
      {data?.announcements.length ? (
        data.announcements.map((item) => (
          <Card key={item.id} onPress={() => navigation.navigate(ROUTES.PENGUMUMAN)}>
            <Text style={styles.meta}>
              {item.class?.name} · {formatDateTime(item.created_at)}
            </Text>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={styles.body} numberOfLines={2}>
              {item.content}
            </Text>
          </Card>
        ))
      ) : (
        <Text style={styles.emptyText}>Belum ada pengumuman.</Text>
      )}

      {data?.classes.length ? (
        <Button
          title="+ Gabung kelas lain"
          variant="secondary"
          onPress={() => navigation.navigate(ROUTES.GABUNG_KELAS)}
          style={styles.topGap}
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: spacing.lg, backgroundColor: colors.background },
  error: { color: colors.danger, fontSize: fontSize.caption, marginBottom: spacing.md },
  topGap: { marginTop: spacing.md },

  hero: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.lg },
  heroText: { flex: 1 },
  greeting: { fontSize: fontSize.body, color: colors.textMuted },
  name: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  date: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: spacing.xs },

  stats: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  stat: { flex: 1, borderRadius: radius.md, borderWidth: 1, padding: spacing.md, alignItems: 'center' },
  statLavender: { backgroundColor: colors.lavender, borderColor: colors.lavenderBorder },
  statMint: { backgroundColor: colors.mint, borderColor: colors.mintBorder },
  statCream: { backgroundColor: colors.cream, borderColor: colors.creamBorder },
  statValue: { fontSize: fontSize.title, fontWeight: '700', color: colors.text },
  statLabel: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2, textAlign: 'center' },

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
  rowInfo: { flex: 1 },
  cardTitle: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
  body: { fontSize: fontSize.body, color: colors.text, marginTop: spacing.xs, lineHeight: 20 },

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

  badge: { marginLeft: spacing.sm, paddingVertical: 2, paddingHorizontal: spacing.sm, borderRadius: radius.pill, borderWidth: 1 },
  badgeNormal: { backgroundColor: colors.surface, borderColor: colors.border },
  badgeUrgent: { backgroundColor: colors.cream, borderColor: colors.creamBorder },
  badgeText: { fontSize: fontSize.caption, fontWeight: '700', color: colors.textMuted },
  badgeTextUrgent: { color: colors.text },
});