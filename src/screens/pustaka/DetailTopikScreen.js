// Detail Topik — isi satu topik pustaka: daftar video/audio/modul dan latihan soalnya.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// route.params: { topicId }
// Di atas: sampul topik dengan Raksa mengintip dari bawah.
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  InfoBox,
  LoadingView,
  Mascot,
  ProgressRing,
  Screen,
  StepHeader,
  TopicCover,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { LIBRARY_TYPES, LIBRARY_TYPE_LABELS, getLibraryTopicDetail } from '../../services/pustaka';
import { colors, fonts, fontSize, gradients, radius, shadow, spacing } from '../../theme';
import { TypeIcon, formatPercent, pustakaStyles } from './PustakaParts';

const ALL = '__semua__';

function ItemRow({ item, number, isNext, onPress }) {
  const done = item.is_completed;
  return (
    <Card onPress={onPress} style={[styles.item, isNext && styles.itemNext]}>
      <TypeIcon type={item.type} />
      <View style={styles.itemText}>
        <Text style={styles.itemEyebrow}>
          Materi {number} · {LIBRARY_TYPE_LABELS[item.type]}
        </Text>
        <Text style={styles.itemTitle} numberOfLines={2}>
          {item.title}
        </Text>
        {isNext ? <Badge label="Berikutnya" tone="lavender" icon="play" style={styles.nextBadge} /> : null}
      </View>
      {done ? (
        <View style={styles.doneBadge} accessibilityLabel="Selesai">
          <Ionicons name="checkmark" size={14} color={colors.white} />
        </View>
      ) : (
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      )}
    </Card>
  );
}

function QuizStat({ value, label, tone }) {
  return (
    <View style={[styles.quizStat, { backgroundColor: tone }]}>
      <Text style={styles.quizStatValue}>{value}</Text>
      <Text style={styles.quizStatLabel}>{label}</Text>
    </View>
  );
}

function QuizCard({ topicId, questionCount, attempt, isAdmin, navigation }) {
  return (
    <Card style={styles.quiz}>
      <View style={styles.quizHead}>
        <View style={styles.quizIcon}>
          <Ionicons name="list" size={20} color="#B4541B" />
        </View>
        <View style={styles.quizText}>
          <Text style={pustakaStyles.eyebrow}>LATIHAN SOAL</Text>
          <Text style={styles.quizTitle}>{questionCount ? `${questionCount} soal pilihan ganda` : 'Sedang disiapkan'}</Text>
        </View>
      </View>

      {!questionCount ? (
        <Text style={styles.quizMeta}>Latihan soal untuk topik ini sedang disiapkan.</Text>
      ) : attempt ? (
        <View style={styles.quizStats}>
          <QuizStat value={formatPercent(attempt.score)} label="Skor terakhir" tone={colors.lavender} />
          <QuizStat value={formatPercent(attempt.best_score)} label="Skor terbaik" tone={colors.mint} />
          <QuizStat value={`${attempt.attempt_count}x`} label="Percobaan" tone={colors.peach} />
        </View>
      ) : (
        <Text style={styles.quizMeta}>Uji pemahamanmu setelah mempelajari materi. Nilai dan pembahasan langsung muncul.</Text>
      )}

      {questionCount ? (
        <>
          <Button
            title={isAdmin ? 'Pratinjau Latihan' : attempt ? 'Ulangi Latihan' : 'Mulai Latihan'}
            icon={attempt ? 'refresh' : 'play'}
            onPress={() => navigation.navigate(ROUTES.LATIHAN_PUSTAKA, { topicId })}
            style={styles.quizButton}
          />
          {attempt && !isAdmin ? (
            <Button
              title="Lihat Pembahasan"
              variant="secondary"
              onPress={() => navigation.navigate(ROUTES.HASIL_LATIHAN_PUSTAKA, { topicId })}
            />
          ) : null}
        </>
      ) : null}
    </Card>
  );
}

export default function DetailTopikScreen({ navigation, route }) {
  const { topicId } = route.params ?? {};
  const { role } = useAuth();
  const isAdmin = role === 'admin';
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState(ALL);

  const load = useCallback(async () => {
    try {
      setDetail(await getLibraryTopicDetail(topicId));
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, [topicId]);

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

  if (!detail && !error) return <LoadingView />;

  if (!detail) {
    return (
      <Screen>
        <StepHeader />
        <EmptyState title="Topik gagal dimuat" message={error} mood="sad" />
        <Button title="Coba lagi" variant="secondary" onPress={load} />
      </Screen>
    );
  }

  const { topic, items, questionCount, attempt } = detail;
  const doneCount = items.filter((item) => item.is_completed).length;
  const ratio = items.length ? doneCount / items.length : 0;
  const nextId = items.find((item) => !item.is_completed)?.id;
  const presentTypes = LIBRARY_TYPES.filter((type) => items.some((item) => item.type === type));
  const shown = filter === ALL ? items : items.filter((item) => item.type === filter);
  const filters = [
    { value: ALL, label: `Semua (${items.length})` },
    ...presentTypes.map((type) => ({
      value: type,
      label: `${LIBRARY_TYPE_LABELS[type]} (${items.filter((item) => item.type === type).length})`,
    })),
  ];

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <StepHeader step={`Topik ${detail.position}/${detail.total}`} />

      <View style={styles.banner}>
        <View style={styles.bannerClip}>
          <TopicCover title={topic.title} subject={topic.subject} height={156} />
          <View style={styles.subjectPill}>
            <Ionicons name="library" size={12} color={colors.primaryDark} />
            <Text style={styles.subjectText}>{topic.subject}</Text>
          </View>
          {!topic.is_published ? <Badge label="Draf" tone="cream" style={styles.draft} /> : null}
          <Mascot size={92} mood={ratio === 1 ? 'celebrate' : 'wink'} style={styles.bannerMascot} />
        </View>
      </View>
      <Text style={pustakaStyles.title}>{topic.title}</Text>
      {topic.description ? <Text style={styles.description}>{topic.description}</Text> : null}

      {items.length ? (
        <Card style={styles.progressCard}>
          <ProgressRing value={ratio} size={66} stroke={8}>
            <Text style={styles.ringText}>{Math.round(ratio * 100)}%</Text>
          </ProgressRing>
          <View style={styles.progressText}>
            <Text style={styles.progressLabel}>Progres topik</Text>
            <Text style={styles.progressValue}>
              {doneCount} dari {items.length} materi selesai
            </Text>
            <Text style={styles.progressHint}>
              {doneCount === items.length ? 'Semua materi selesai. Saatnya latihan!' : 'Lanjutkan dari materi berikutnya.'}
            </Text>
          </View>
        </Card>
      ) : null}

      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      <Text style={[pustakaStyles.sectionTitle, styles.section]}>Materi</Text>
      {presentTypes.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filters}>
          {filters.map((option) => {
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
      ) : null}

      {items.length === 0 ? (
        <EmptyState title="Belum ada materi" message="Materi untuk topik ini sedang disiapkan." />
      ) : (
        shown.map((item) => (
          <ItemRow
            key={item.id}
            item={item}
            number={items.indexOf(item) + 1}
            isNext={!isAdmin && item.id === nextId}
            onPress={() => navigation.navigate(ROUTES.MATERI_PUSTAKA, { itemId: item.id })}
          />
        ))
      )}

      <QuizCard topicId={topic.id} questionCount={questionCount} attempt={attempt} isAdmin={isAdmin} navigation={navigation} />

      {isAdmin ? (
        <Button
          title="Kelola Topik Ini"
          icon="create-outline"
          variant="outline"
          onPress={() => navigation.navigate(ROUTES.KELOLA_TOPIK, { topicId: topic.id })}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },
  banner: { borderRadius: radius.xl, backgroundColor: colors.white, marginBottom: spacing.md, ...shadow.soft },
  bannerClip: { borderRadius: radius.xl, overflow: 'hidden' },
  bannerMascot: { position: 'absolute', left: spacing.md, bottom: -22 },
  draft: { position: 'absolute', top: spacing.sm + 4, right: spacing.sm + 4 },
  subjectPill: {
    position: 'absolute',
    top: spacing.sm + 4,
    left: spacing.sm + 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  subjectText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption, color: colors.primaryDark },
  description: { fontFamily: fonts.regular, fontSize: fontSize.body, color: colors.textMuted, lineHeight: 21, marginTop: spacing.sm },

  progressCard: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.lg },
  ringText: { fontFamily: fonts.black, fontSize: fontSize.caption + 1, color: colors.text },
  progressText: { flex: 1, marginLeft: spacing.md },
  progressLabel: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, color: colors.primary, letterSpacing: 0.3 },
  progressValue: { fontFamily: fonts.black, fontSize: fontSize.body + 1, color: colors.text, marginTop: 2 },
  progressHint: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },

  section: { marginTop: spacing.sm },
  filterScroll: { flexGrow: 0, marginHorizontal: -spacing.lg, marginBottom: spacing.md },
  filters: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  chip: { paddingVertical: spacing.xs + 3, paddingHorizontal: spacing.md, borderRadius: radius.pill },
  chipIdle: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.lavenderBorder },
  chipText: { fontFamily: fonts.bold, fontSize: fontSize.caption + 1, color: colors.text },
  chipTextActive: { color: colors.white },

  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm + 2 },
  itemNext: { borderWidth: 1.5, borderColor: colors.primary },
  itemText: { flex: 1 },
  itemEyebrow: { fontFamily: fonts.bold, fontSize: fontSize.caption - 1, color: colors.textMuted },
  itemTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.body + 1, color: colors.text, marginTop: 1 },
  nextBadge: { alignSelf: 'flex-start', marginTop: spacing.xs + 2 },
  doneBadge: {
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },

  quiz: { marginTop: spacing.md, borderWidth: 1.5, borderColor: colors.peachBorder },
  quizHead: { flexDirection: 'row', alignItems: 'center' },
  quizIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.peach,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  quizText: { flex: 1 },
  quizTitle: { fontFamily: fonts.black, fontSize: fontSize.subtitle, color: colors.text, marginTop: 2 },
  quizMeta: { fontFamily: fonts.regular, fontSize: fontSize.caption + 1, color: colors.textMuted, lineHeight: 19, marginTop: spacing.sm },
  quizStats: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  quizStat: { flex: 1, alignItems: 'center', borderRadius: radius.md, paddingVertical: spacing.sm + 2 },
  quizStatValue: { fontFamily: fonts.black, fontSize: fontSize.title, color: colors.text },
  quizStatLabel: { fontFamily: fonts.semibold, fontSize: fontSize.caption - 1, color: colors.textMuted, marginTop: 2 },
  quizButton: { marginTop: spacing.md, marginBottom: spacing.sm },
});