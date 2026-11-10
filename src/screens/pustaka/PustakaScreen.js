// Pustaka Materi — daftar topik materi umum (mis. Sistem Operasi) untuk semua pengguna.
// Pemilik: PJ-2.
// Siswa: tab "Pustaka". Guru: dari pintasan Beranda. Admin: tab "Pratinjau" (ikut melihat draf).
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { AppTextInput, Badge, ChoiceChips, EmptyState, InfoBox, LoadingView, ProgressBar, Screen } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { getLibraryTopics } from '../../services/pustaka';
import { colors, fontSize, radius, spacing } from '../../theme';
import { ContentCounts, formatPercent, pustakaStyles } from './PustakaParts';

const ALL = '__semua__';

function TopicCard({ topic, number, highlight, onPress }) {
  const progress = topic.itemCount ? topic.completedCount / topic.itemCount : 0;
  const done = topic.itemCount > 0 && topic.completedCount === topic.itemCount;
  const tone = done ? styles.cardDone : highlight ? styles.cardNext : styles.cardIdle;

  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.card, tone, pressed && pustakaStyles.pressed]}>
      <View style={styles.cardTop}>
        <View style={styles.cardNumber}>
          <Text style={styles.cardNumberText}>{String(number).padStart(2, '0')}</Text>
        </View>
        <View style={styles.cardText}>
          <Text style={pustakaStyles.eyebrow} numberOfLines={1}>
            {highlight ? 'LANJUTKAN BELAJAR' : topic.subject.toUpperCase()}
          </Text>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {topic.title}
          </Text>
        </View>
        {!topic.is_published ? <Badge label="Draf" tone="cream" /> : null}
        {done ? <Ionicons name="checkmark-circle" size={22} color={colors.successDark} /> : null}
      </View>

      <ContentCounts typeCounts={topic.typeCounts} questionCount={topic.questionCount} style={styles.counts} />

      {topic.itemCount ? (
        <View style={styles.progressRow}>
          <ProgressBar value={progress} height={6} style={styles.progressBar} />
          <Text style={styles.progressText}>
            {topic.completedCount}/{topic.itemCount}
          </Text>
        </View>
      ) : null}

      {topic.attempt ? (
        <Text style={styles.score}>
          Skor latihan terbaik: <Text style={styles.scoreValue}>{formatPercent(topic.attempt.best_score)}</Text>
        </Text>
      ) : null}
    </Pressable>
  );
}

export default function PustakaScreen({ navigation }) {
  const { role } = useAuth();
  const [topics, setTopics] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState(ALL);

  const load = useCallback(async () => {
    setError(null);
    try {
      setTopics(await getLibraryTopics());
    } catch (e) {
      setError(e.message);
      setTopics((current) => current ?? []);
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

  if (!topics) return <LoadingView />;

  const subjects = [...new Set(topics.map((topic) => topic.subject))];
  const keyword = query.trim().toLowerCase();
  const visible = topics.filter(
    (topic) =>
      (subject === ALL || topic.subject === subject) &&
      (!keyword || `${topic.title} ${topic.description ?? ''}`.toLowerCase().includes(keyword))
  );
  const totalItems = topics.reduce((sum, topic) => sum + topic.itemCount, 0);
  const totalDone = topics.reduce((sum, topic) => sum + topic.completedCount, 0);
  // Topik yang disorot: topik pertama yang sudah dimulai tetapi belum selesai, atau topik pertama yang belum selesai.
  const unfinished = topics.filter((topic) => topic.itemCount && topic.completedCount < topic.itemCount);
  const highlightId = (unfinished.find((topic) => topic.completedCount > 0) ?? unfinished[0])?.id;

  return (
    <Screen edges={[]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <View style={styles.hero}>
        <View style={styles.heroRow}>
          <View style={styles.heroText}>
            <Text style={styles.heroLabel}>Pustaka Materi</Text>
            <Text style={styles.heroTitle}>Belajar mandiri, kapan saja</Text>
            <Text style={styles.heroMeta}>
              {totalDone}/{totalItems} materi selesai
            </Text>
          </View>
          <Ionicons name="library" size={36} color={colors.violet} />
        </View>
        <ProgressBar value={totalItems ? totalDone / totalItems : 0} style={styles.heroBar} />
      </View>

      {role === 'admin' ? (
        <InfoBox
          tone="cream"
          title="Pratinjau pengguna"
          message="Begini pustaka terlihat oleh siswa dan guru. Topik berlabel Draf hanya terlihat oleh pengelola."
          style={styles.info}
        />
      ) : null}

      {topics.length ? (
        <AppTextInput icon="search-outline" placeholder="Cari topik, mis. penjadwalan" value={query} onChangeText={setQuery} />
      ) : null}

      {subjects.length > 1 ? (
        <ChoiceChips
          options={[{ value: ALL, label: 'Semua' }, ...subjects.map((value) => ({ value, label: value }))]}
          value={subject}
          onChange={setSubject}
        />
      ) : null}

      {error ? <Text style={pustakaStyles.error}>{error}</Text> : null}

      {topics.length === 0 ? (
        <EmptyState title="Pustaka masih kosong" message="Tim Raksara sedang menyiapkan materi. Cek lagi nanti, ya." />
      ) : visible.length === 0 ? (
        <EmptyState title="Topik tidak ditemukan" message="Coba kata kunci lain." />
      ) : (
        visible.map((topic) => (
          <TopicCard
            key={topic.id}
            topic={topic}
            number={topics.indexOf(topic) + 1}
            highlight={topic.id === highlightId}
            onPress={() => navigation.navigate(ROUTES.DETAIL_TOPIK, { topicId: topic.id })}
          />
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.periwinkle, borderRadius: radius.lg, padding: spacing.md + 4, marginBottom: spacing.lg },
  heroRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroText: { flex: 1, paddingRight: spacing.sm },
  heroLabel: { fontSize: fontSize.caption + 1, color: colors.primaryDark },
  heroTitle: { fontSize: fontSize.title, fontWeight: '700', color: colors.text, marginTop: 2 },
  heroMeta: { fontSize: fontSize.caption, color: colors.primaryDark, marginTop: spacing.xs },
  heroBar: { marginTop: spacing.md, backgroundColor: 'rgba(255,255,255,0.7)' },
  info: { marginBottom: spacing.md },

  card: { borderRadius: radius.lg + 4, borderWidth: 1, padding: spacing.md, marginBottom: spacing.sm + 2 },
  cardIdle: { backgroundColor: colors.background, borderColor: colors.lavenderBorder },
  cardNext: { backgroundColor: colors.violetSoft, borderColor: colors.violetSoft },
  cardDone: { backgroundColor: colors.mint, borderColor: colors.mint },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cardNumber: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.xs,
  },
  cardNumberText: { fontSize: fontSize.caption, fontWeight: '700', color: colors.violet },
  cardText: { flex: 1 },
  cardTitle: { fontSize: fontSize.subtitle + 1, fontWeight: '700', color: colors.text, marginTop: 2 },
  counts: { marginTop: spacing.md },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm + 2 },
  progressBar: { flex: 1, backgroundColor: 'rgba(123,92,214,0.15)' },
  progressText: { fontSize: fontSize.caption, fontWeight: '600', color: colors.text },
  score: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: spacing.sm },
  scoreValue: { fontWeight: '700', color: colors.successDark },
});
