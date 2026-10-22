// Tugas (tab siswa) — daftar tugas & latihan dari semua kelas beserta status pengumpulannya.
// Pemilik: PJ-2.
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Button, EmptyState, InfoBox, LoadingView, Screen } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { getJoinedClasses } from '../../services/kelas';
import { getMyAssignments, isPastDeadline } from '../../services/tugas';
import { colors, fontSize, radius, spacing } from '../../theme';
import { STATUS_META, formatScore, formatShortDateTime, toneColors } from './TugasParts';

const STATUS_ORDER = { belum: 0, menunggu: 1, dinilai: 2 };

function describe(item) {
  if (item.status === 'dinilai') {
    return {
      meta: item.type === 'latihan' ? 'Pembahasan soal tersedia' : 'Nilai dan feedback tersedia',
      badge: `Sudah dinilai · ${formatScore(item.submission.score)}`,
    };
  }
  if (item.status === 'menunggu') return { meta: 'Jawaban sudah dikumpulkan', badge: 'Sedang dinilai' };
  if (!item.deadline) return { meta: item.type === 'latihan' ? 'Latihan · tanpa tenggat' : 'Tanpa tenggat', badge: 'Belum dikumpulkan' };
  return {
    meta: `${isPastDeadline(item) ? 'Lewat tenggat' : 'Tenggat'} ${formatShortDateTime(item.deadline).replace(',', ' ·')}`,
    badge: item.type === 'latihan' ? 'Belum dikerjakan' : 'Belum dikumpulkan',
  };
}

function AssignmentCard({ item, onPress }) {
  const meta = STATUS_META[item.status];
  const tone = toneColors(meta.tone);
  const text = describe(item);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, { backgroundColor: tone.backgroundColor }, pressed && styles.pressed]}
    >
      <View style={styles.cardIcon}>
        <Ionicons name={meta.icon} size={16} color={tone.color} />
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.cardMeta} numberOfLines={1}>
          {text.meta}
        </Text>
        <Text style={styles.cardClass} numberOfLines={1}>
          {[item.type === 'latihan' ? 'Latihan' : 'Tugas', item.class?.subject].filter(Boolean).join(' · ')}
        </Text>
      </View>
      <View style={styles.cardBadge}>
        <Text style={[styles.cardBadgeText, { color: tone.color }]} numberOfLines={2}>
          {text.badge}
        </Text>
      </View>
    </Pressable>
  );
}

export default function DaftarTugasScreen({ navigation }) {
  const [data, setData] = useState(null); // { classCount, items }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [classes, items] = await Promise.all([getJoinedClasses(), getMyAssignments()]);
      items.sort(
        (a, b) =>
          STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
          new Date(a.deadline ?? '2999-01-01') - new Date(b.deadline ?? '2999-01-01')
      );
      setData({ classCount: classes.length, items });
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

  function openItem(item) {
    if (item.type === 'latihan' && item.submission) {
      navigation.navigate(ROUTES.HASIL_LATIHAN, { assignmentId: item.id });
    } else if (item.status === 'dinilai') {
      navigation.navigate(ROUTES.DETAIL_NILAI_TUGAS, { assignmentId: item.id, submissionId: item.submission.id });
    } else {
      navigation.navigate(ROUTES.DETAIL_TUGAS, { assignmentId: item.id });
    }
  }

  if (!data && !error) return <LoadingView />;

  const items = data?.items ?? [];
  const pending = items.filter((item) => item.status === 'belum').length;
  const waiting = items.filter((item) => item.status === 'menunggu').length;

  return (
    <Screen edges={[]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <View style={styles.intro}>
        <Text style={styles.introText}>Kelola tenggat dan pantau status pengumpulanmu.</Text>
        <View style={styles.introIcon}>
          <Ionicons name="clipboard-outline" size={26} color={colors.primaryDark} />
        </View>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {data && data.classCount === 0 ? (
        <View>
          <EmptyState title="Kamu belum bergabung ke kelas" message="Gabung kelas dengan kode dari guru untuk melihat tugas." />
          <Button title="Gabung Kelas" onPress={() => navigation.navigate(ROUTES.GABUNG_KELAS)} />
        </View>
      ) : data ? (
        <>
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{pending}</Text>
              <Text style={styles.statLabel}>Belum terkumpul</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{waiting}</Text>
              <Text style={[styles.statLabel, styles.statLabelPurple]}>Menunggu penilaian</Text>
            </View>
          </View>

          {items.length ? (
            items.map((item) => <AssignmentCard key={item.id} item={item} onPress={() => openItem(item)} />)
          ) : (
            <EmptyState title="Belum ada tugas" message="Tugas dan latihan dari guru akan muncul di sini." />
          )}

          <InfoBox
            title="Sebelum mengumpulkan"
            message="Periksa kembali berkas. Status berubah setelah tugas berhasil terkirim."
            style={styles.info}
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  introText: { flex: 1, fontSize: fontSize.body, color: colors.primaryDark, lineHeight: 20, paddingRight: spacing.md },
  introIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: { color: colors.danger, fontSize: fontSize.caption, marginBottom: spacing.md },

  stats: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  stat: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    padding: spacing.md,
    paddingVertical: spacing.lg,
  },
  statValue: { fontSize: fontSize.heading + 4, fontWeight: '700', color: colors.text },
  statLabel: { flex: 1, fontSize: fontSize.caption, fontWeight: '600', color: colors.text },
  statLabelPurple: { color: colors.primaryDark },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.lg,
    padding: spacing.md,
    paddingVertical: spacing.md + 4,
    marginBottom: spacing.sm + 2,
  },
  pressed: { opacity: 0.75 },
  cardIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  cardBody: { flex: 1 },
  cardTitle: { fontSize: fontSize.body + 1, fontWeight: '700', color: colors.text },
  cardMeta: { fontSize: fontSize.caption, color: colors.primaryDark, marginTop: 2 },
  cardClass: { fontSize: fontSize.caption - 1, color: colors.textMuted, marginTop: 2 },
  cardBadge: {
    maxWidth: 120,
    marginLeft: spacing.sm,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
  cardBadgeText: { fontSize: fontSize.caption - 1, fontWeight: '700', textAlign: 'center' },
  info: { marginTop: spacing.sm },
});
