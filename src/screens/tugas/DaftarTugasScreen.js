// Tugas (tab siswa) — daftar tugas & latihan dari semua kelas beserta status pengumpulannya.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, EmptyState, InfoBox, LoadingView, Screen, StatTile } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { getJoinedClasses } from '../../services/kelas';
import { getMyAssignments, isPastDeadline } from '../../services/tugas';
import { colors, fonts, fontSize, gradients, radius, spacing } from '../../theme';
import { toneFor } from '../../theme/tones';
import { STATUS_META, formatScore, formatShortDateTime, toneColors } from './TugasParts';

const STATUS_ORDER = { belum: 0, menunggu: 1, dinilai: 2 };
const FILTERS = [
  { value: 'semua', label: 'Semua' },
  { value: 'belum', label: 'Belum' },
  { value: 'menunggu', label: 'Menunggu' },
  { value: 'dinilai', label: 'Dinilai' },
];

function describe(item) {
  if (item.status === 'dinilai') {
    return {
      meta: item.type === 'latihan' ? 'Pembahasan soal tersedia' : 'Nilai dan feedback tersedia',
      badge: `Nilai ${formatScore(item.submission.score)}`,
      late: false,
    };
  }
  if (item.status === 'menunggu') return { meta: 'Jawaban sudah dikumpulkan', badge: 'Sedang dinilai', late: false };
  if (!item.deadline) return { meta: 'Tanpa tenggat', badge: item.type === 'latihan' ? 'Belum dikerjakan' : 'Belum dikumpulkan', late: false };
  const late = isPastDeadline(item);
  return {
    meta: `${late ? 'Lewat tenggat' : 'Tenggat'} ${formatShortDateTime(item.deadline)}`,
    badge: item.type === 'latihan' ? 'Belum dikerjakan' : 'Belum dikumpulkan',
    late,
  };
}

function AssignmentCard({ item, onPress }) {
  const meta = STATUS_META[item.status];
  const status = toneColors(meta.tone);
  const subject = toneFor(item.class?.subject);
  const text = describe(item);

  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={[styles.cardIcon, { backgroundColor: subject.bg }]}>
        <Ionicons name={item.type === 'latihan' ? 'list' : 'document-text'} size={20} color={subject.ink} />
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardClass} numberOfLines={1}>
          {[item.type === 'latihan' ? 'Latihan' : 'Tugas', item.class?.subject].filter(Boolean).join(' · ')}
        </Text>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <View style={styles.metaRow}>
          <Ionicons
            name={item.status === 'belum' ? 'time-outline' : 'checkmark-circle-outline'}
            size={13}
            color={text.late ? colors.danger : colors.textMuted}
          />
          <Text style={[styles.cardMeta, text.late && styles.cardMetaLate]} numberOfLines={1}>
            {text.meta}
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: status.backgroundColor }]}>
          <Ionicons name={meta.icon} size={12} color={status.color} />
          <Text style={[styles.badgeText, { color: status.color }]}>{text.badge}</Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Card>
  );
}

export default function DaftarTugasScreen({ navigation }) {
  const [data, setData] = useState(null); // { classCount, items }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('semua');

  const load = useCallback(async () => {
    try {
      const [classes, items] = await Promise.all([getJoinedClasses(), getMyAssignments()]);
      items.sort(
        (a, b) =>
          STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
          new Date(a.deadline ?? '2999-01-01') - new Date(b.deadline ?? '2999-01-01')
      );
      setData({ classCount: classes.length, items });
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
  const count = (status) => items.filter((item) => item.status === status).length;
  const visible = filter === 'semua' ? items : items.filter((item) => item.status === filter);

  return (
    <Screen edges={[]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      {data && data.classCount === 0 ? (
        <View>
          <EmptyState title="Kamu belum bergabung ke kelas" message="Gabung kelas dengan kode dari guru untuk melihat tugas." />
          <Button title="Gabung Kelas" icon="arrow-forward" onPress={() => navigation.navigate(ROUTES.GABUNG_KELAS)} />
        </View>
      ) : data ? (
        <>
          <View style={styles.stats}>
            <StatTile icon="alert-circle" value={count('belum')} label="Belum terkumpul" tone="cream" />
            <StatTile icon="time" value={count('menunggu')} label="Menunggu nilai" tone="lavender" />
            <StatTile icon="checkmark-done" value={count('dinilai')} label="Sudah dinilai" tone="mint" />
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
            contentContainerStyle={styles.filters}
          >
            {FILTERS.map((option) => {
              const selected = filter === option.value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => setFilter(option.value)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  {selected ? (
                    <LinearGradient colors={gradients.violet} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.chip}>
                      <Text style={[styles.chipText, styles.chipTextActive]}>{option.label}</Text>
                    </LinearGradient>
                  ) : (
                    <View style={[styles.chip, styles.chipIdle]}>
                      <Text style={styles.chipText}>{option.label}</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>

          {visible.length ? (
            visible.map((item) => <AssignmentCard key={item.id} item={item} onPress={() => openItem(item)} />)
          ) : (
            <EmptyState
              title={items.length ? 'Tidak ada tugas di sini' : 'Belum ada tugas'}
              message={items.length ? 'Coba pilih filter lain.' : 'Tugas dan latihan dari guru akan muncul di sini.'}
              mood={items.length ? 'happy' : 'think'}
            />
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
  gap: { marginBottom: spacing.md },
  stats: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },

  filterScroll: { flexGrow: 0, marginHorizontal: -spacing.lg, marginBottom: spacing.md },
  filters: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  chip: { paddingVertical: spacing.xs + 3, paddingHorizontal: spacing.md, borderRadius: radius.pill },
  chipIdle: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.lavenderBorder },
  chipText: { fontFamily: fonts.bold, fontSize: fontSize.caption + 1, color: colors.text },
  chipTextActive: { color: colors.white },

  card: { flexDirection: 'row', alignItems: 'center' },
  cardIcon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  cardBody: { flex: 1, marginRight: spacing.sm },
  cardClass: { fontFamily: fonts.bold, fontSize: fontSize.caption - 1, color: colors.primary },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.body + 1, color: colors.text, marginTop: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  cardMeta: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted },
  cardMetaLate: { color: colors.danger },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  badgeText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1 },
  info: { marginTop: spacing.sm },
});