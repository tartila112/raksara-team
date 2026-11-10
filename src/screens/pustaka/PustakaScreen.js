// Pustaka Materi — daftar topik materi umum (mis. Sistem Operasi) untuk semua pengguna.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// Siswa: tab "Pustaka". Guru: dari pintasan Beranda. Admin: tab "Pratinjau" (ikut melihat draf).
// Tampilan: sapaan bersama maskot, kartu "Lanjutkan belajar", lalu rak topik 2 kolom bersampul.
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  AppTextInput,
  EmptyState,
  InfoBox,
  LoadingView,
  Mascot,
  ProgressBar,
  Screen,
  Sparkle,
  TopicCover,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { getLibraryTopics } from '../../services/pustaka';
import { colors, fonts, fontSize, gradients, radius, shadow, spacing } from '../../theme';
import { formatPercent } from './PustakaParts';

const ALL = '__semua__';

function topicMeta(topic) {
  return [
    topic.itemCount ? `${topic.itemCount} materi` : 'Belum ada materi',
    topic.questionCount ? `${topic.questionCount} soal` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

function CornerBadges({ topic, number }) {
  const done = topic.itemCount > 0 && topic.completedCount === topic.itemCount;
  return (
    <>
      <View style={styles.numberPill}>
        <Text style={styles.numberText}>{String(number).padStart(2, '0')}</Text>
      </View>
      {done ? (
        <View style={styles.doneBadge} accessibilityLabel="Selesai">
          <Ionicons name="checkmark" size={14} color={colors.white} />
        </View>
      ) : !topic.is_published ? (
        <View style={styles.draftBadge}>
          <Text style={styles.draftText}>Draf</Text>
        </View>
      ) : null}
    </>
  );
}

// Kartu besar untuk topik yang sedang dipelajari.
function FeaturedCard({ topic, number, onPress }) {
  const progress = topic.itemCount ? topic.completedCount / topic.itemCount : 0;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.featured, pressed && styles.pressed]}>
      <View style={styles.clipXl}>
        <View>
          <TopicCover title={topic.title} subject={topic.subject} height={126} />
          <CornerBadges topic={topic} number={number} />
        </View>
        <View style={styles.featuredBody}>
          <Text style={styles.featuredEyebrow}>{topic.subject.toUpperCase()}</Text>
          <Text style={styles.featuredTitle} numberOfLines={2}>
            {topic.title}
          </Text>
          <View style={styles.progressRow}>
            <ProgressBar value={progress} height={7} style={styles.flex} />
            <Text style={styles.progressText}>
              {topic.completedCount}/{topic.itemCount}
            </Text>
          </View>
          <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.featuredButton}>
            <Text style={styles.featuredButtonText}>{topic.completedCount ? 'Lanjutkan' : 'Mulai belajar'}</Text>
            <Ionicons name="arrow-forward" size={16} color={colors.white} />
          </LinearGradient>
        </View>
      </View>
    </Pressable>
  );
}

// Kartu buku di rak 2 kolom.
function BookCard({ topic, number, onPress }) {
  const progress = topic.itemCount ? topic.completedCount / topic.itemCount : 0;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.book, pressed && styles.pressed]}>
      <View style={styles.clipLg}>
        <View>
          <TopicCover title={topic.title} subject={topic.subject} height={92} />
          <CornerBadges topic={topic} number={number} />
        </View>
        <View style={styles.bookBody}>
          <Text style={styles.bookEyebrow} numberOfLines={1}>
            {topic.subject}
          </Text>
          <Text style={styles.bookTitle} numberOfLines={2}>
            {topic.title}
          </Text>
          <Text style={styles.bookMeta} numberOfLines={1}>
            {topicMeta(topic)}
          </Text>
          <View style={styles.flex} />
          {topic.itemCount ? <ProgressBar value={progress} height={5} style={styles.bookBar} /> : null}
          {topic.attempt ? (
            <View style={styles.scoreRow}>
              <Ionicons name="trophy" size={12} color="#E0A000" />
              <Text style={styles.score}>Skor terbaik {formatPercent(topic.attempt.best_score)}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export default function PustakaScreen({ navigation }) {
  const { role, profile } = useAuth();
  const [topics, setTopics] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState(ALL);

  const load = useCallback(async () => {
    try {
      setTopics(await getLibraryTopics());
      setError(null);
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
  const filtering = Boolean(keyword) || subject !== ALL;
  const visible = topics.filter(
    (topic) =>
      (subject === ALL || topic.subject === subject) &&
      (!keyword || `${topic.title} ${topic.description ?? ''}`.toLowerCase().includes(keyword))
  );
  const totalItems = topics.reduce((sum, topic) => sum + topic.itemCount, 0);
  const totalDone = topics.reduce((sum, topic) => sum + topic.completedCount, 0);
  // Topik yang disorot: topik pertama yang sudah dimulai tetapi belum selesai, atau topik pertama yang belum selesai.
  const unfinished = topics.filter((topic) => topic.itemCount && topic.completedCount < topic.itemCount);
  const featured = role === 'admin' ? null : (unfinished.find((topic) => topic.completedCount > 0) ?? unfinished[0]);
  const firstName = profile?.full_name?.split(' ')[0];

  // Rak 2 kolom: [[a, b], [c, d], [e]]
  const rows = [];
  for (let i = 0; i < visible.length; i += 2) rows.push(visible.slice(i, i + 2));
  const open = (topic) => navigation.navigate(ROUTES.DETAIL_TOPIK, { topicId: topic.id });

  return (
    <Screen edges={[]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View style={[styles.circle, styles.circleBig]} />
        <View style={[styles.circle, styles.circleSmall]} />
        <Sparkle size={14} color="#FFFFFF" twinkle style={styles.sparkleA} />
        <Sparkle size={10} color="#FFFFFF" twinkle style={styles.sparkleB} />
        <View style={styles.heroText}>
          <Text style={styles.heroHello}>{firstName ? `Hai, ${firstName}!` : 'Hai!'}</Text>
          <Text style={styles.heroTitle}>Mau belajar apa hari ini?</Text>
          <View style={styles.heroChip}>
            <Ionicons name="library" size={12} color={colors.white} />
            <Text style={styles.heroChipText}>
              {totalDone}/{totalItems} materi selesai
            </Text>
          </View>
          <View style={styles.heroBar}>
            <View style={[styles.heroBarFill, { width: `${totalItems ? (totalDone / totalItems) * 100 : 0}%` }]} />
          </View>
        </View>
        <Mascot size={112} mood="happy" style={styles.heroMascot} />
      </LinearGradient>

      {role === 'admin' ? (
        <InfoBox
          tone="cream"
          icon="eye"
          title="Pratinjau pengguna"
          message="Begini pustaka terlihat oleh siswa dan guru. Topik berlabel Draf hanya terlihat oleh pengelola."
          style={styles.gap}
        />
      ) : null}

      {topics.length ? (
        <AppTextInput icon="search-outline" placeholder="Cari topik, mis. penjadwalan" value={query} onChangeText={setQuery} />
      ) : null}

      {subjects.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filters}>
          {[{ value: ALL, label: 'Semua' }, ...subjects.map((value) => ({ value, label: value }))].map((option) => {
            const selected = subject === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => setSubject(option.value)}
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
      ) : null}

      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      {topics.length === 0 ? (
        <EmptyState title="Pustaka masih kosong" message="Tim Raksara sedang menyiapkan materi. Cek lagi nanti, ya." />
      ) : visible.length === 0 ? (
        <EmptyState title="Topik tidak ditemukan" message="Coba kata kunci lain." />
      ) : (
        <>
          {featured && !filtering ? (
            <>
              <Text style={styles.section}>Lanjutkan belajar</Text>
              <FeaturedCard topic={featured} number={topics.indexOf(featured) + 1} onPress={() => open(featured)} />
            </>
          ) : null}

          <Text style={styles.section}>{filtering ? `${visible.length} topik ditemukan` : 'Semua topik'}</Text>
          {rows.map((row) => (
            <View key={row[0].id} style={styles.row}>
              {row.map((topic) => (
                <BookCard key={topic.id} topic={topic} number={topics.indexOf(topic) + 1} onPress={() => open(topic)} />
              ))}
              {row.length === 1 ? <View style={styles.flex} /> : null}
            </View>
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { marginBottom: spacing.md },
  pressed: { transform: [{ scale: 0.98 }] },

  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.xl,
    paddingVertical: spacing.lg,
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
    marginBottom: spacing.lg,
    overflow: 'hidden',
    ...shadow.strong,
  },
  circle: { position: 'absolute', borderRadius: radius.pill, backgroundColor: '#FFFFFF' },
  circleBig: { width: 170, height: 170, right: -40, top: -60, opacity: 0.15 },
  circleSmall: { width: 80, height: 80, left: -24, bottom: -36, opacity: 0.12 },
  sparkleA: { position: 'absolute', top: spacing.md, right: 128 },
  sparkleB: { position: 'absolute', bottom: spacing.lg, right: 22 },
  heroText: { flex: 1, paddingRight: spacing.xs },
  heroHello: { fontFamily: fonts.bold, fontSize: fontSize.body, color: 'rgba(255,255,255,0.92)' },
  heroTitle: { fontFamily: fonts.black, fontSize: fontSize.title + 2, color: colors.white, marginTop: 2, lineHeight: 27 },
  heroChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    marginTop: spacing.sm + 2,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.24)',
  },
  heroChipText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, color: colors.white },
  heroBar: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)', marginTop: spacing.sm, overflow: 'hidden' },
  heroBarFill: { height: 6, borderRadius: 3, backgroundColor: colors.white },
  heroMascot: { marginBottom: -spacing.md },

  filterScroll: { flexGrow: 0, marginHorizontal: -spacing.lg, marginBottom: spacing.md },
  filters: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  chip: { paddingVertical: spacing.xs + 3, paddingHorizontal: spacing.md, borderRadius: radius.pill },
  chipIdle: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.lavenderBorder },
  chipText: { fontFamily: fonts.bold, fontSize: fontSize.caption + 1, color: colors.text },
  chipTextActive: { color: colors.white },

  section: { fontFamily: fonts.black, fontSize: fontSize.subtitle + 1, color: colors.text, marginBottom: spacing.sm + 2 },

  numberPill: {
    position: 'absolute',
    top: spacing.sm + 2,
    left: spacing.sm + 2,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  numberText: { fontFamily: fonts.black, fontSize: fontSize.caption, color: colors.text },
  doneBadge: {
    position: 'absolute',
    top: spacing.sm + 2,
    right: spacing.sm + 2,
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  draftBadge: {
    position: 'absolute',
    top: spacing.sm + 2,
    right: spacing.sm + 2,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.cream,
  },
  draftText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, color: colors.creamText },

  featured: { borderRadius: radius.xl, backgroundColor: colors.white, marginBottom: spacing.lg, ...shadow.soft },
  clipXl: { borderRadius: radius.xl, overflow: 'hidden' },
  featuredBody: { padding: spacing.md },
  featuredEyebrow: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, color: colors.primary, letterSpacing: 0.3 },
  featuredTitle: { fontFamily: fonts.black, fontSize: fontSize.title, color: colors.text, marginTop: 2 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm + 2 },
  progressText: { fontFamily: fonts.bold, fontSize: fontSize.caption, color: colors.textMuted },
  featuredButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.md,
    paddingVertical: spacing.sm + 3,
    borderRadius: radius.pill,
  },
  featuredButtonText: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.white },

  row: { flexDirection: 'row', gap: spacing.sm + 4, marginBottom: spacing.sm + 4 },
  book: { flex: 1, borderRadius: radius.lg + 2, backgroundColor: colors.white, ...shadow.soft },
  clipLg: { flex: 1, borderRadius: radius.lg + 2, overflow: 'hidden' },
  bookBody: { flex: 1, padding: spacing.sm + 4, minHeight: 112 },
  bookEyebrow: { fontFamily: fonts.bold, fontSize: fontSize.caption - 2, color: colors.primary },
  bookTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text, marginTop: 2, lineHeight: 19 },
  bookMeta: { fontFamily: fonts.semibold, fontSize: fontSize.caption - 1, color: colors.textMuted, marginTop: spacing.xs },
  bookBar: { marginTop: spacing.sm },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.xs + 2 },
  score: { fontFamily: fonts.bold, fontSize: fontSize.caption - 2, color: colors.textMuted },
});