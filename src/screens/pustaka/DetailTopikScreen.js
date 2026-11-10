// Detail Topik — isi satu topik pustaka: daftar video/audio/modul dan latihan soalnya.
// Pemilik: PJ-2.
// route.params: { topicId }
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, ChoiceChips, EmptyState, LoadingView, ProgressBar, Screen, StepHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { LIBRARY_TYPES, LIBRARY_TYPE_LABELS, getLibraryTopicDetail } from '../../services/pustaka';
import { colors, fontSize, radius, spacing } from '../../theme';
import { TypeIcon, formatPercent, pustakaStyles } from './PustakaParts';

const ALL = '__semua__';

function ItemRow({ item, number, isNext, onPress }) {
  const done = item.is_completed;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${LIBRARY_TYPE_LABELS[item.type]}: ${item.title}${done ? ', selesai' : ''}`}
      style={({ pressed }) => [styles.item, done ? styles.itemDone : isNext ? styles.itemNext : null, pressed && pustakaStyles.pressed]}
    >
      <TypeIcon type={item.type} />
      <View style={styles.itemText}>
        <Text style={pustakaStyles.eyebrow}>
          {isNext ? 'BERIKUTNYA · ' : ''}MATERI {number} · {LIBRARY_TYPE_LABELS[item.type].toUpperCase()}
        </Text>
        <Text style={styles.itemTitle} numberOfLines={2}>
          {item.title}
        </Text>
      </View>
      <Ionicons
        name={done ? 'checkmark-circle' : 'chevron-forward'}
        size={done ? 22 : 18}
        color={done ? colors.successDark : colors.textMuted}
      />
    </Pressable>
  );
}

function QuizCard({ topicId, questionCount, attempt, isAdmin, navigation }) {
  if (!questionCount) {
    return (
      <View style={styles.quiz}>
        <Text style={pustakaStyles.eyebrow}>LATIHAN SOAL</Text>
        <Text style={styles.quizMeta}>Latihan soal untuk topik ini sedang disiapkan.</Text>
      </View>
    );
  }

  return (
    <View style={styles.quiz}>
      <View style={styles.quizHead}>
        <View style={styles.quizIcon}>
          <Ionicons name="create-outline" size={20} color={colors.violet} />
        </View>
        <View style={styles.quizText}>
          <Text style={pustakaStyles.eyebrow}>LATIHAN SOAL</Text>
          <Text style={styles.quizTitle}>{questionCount} soal pilihan ganda</Text>
        </View>
      </View>

      {attempt ? (
        <View style={styles.quizStats}>
          <View style={styles.quizStat}>
            <Text style={styles.quizStatValue}>{formatPercent(attempt.score)}</Text>
            <Text style={styles.quizStatLabel}>Skor terakhir</Text>
          </View>
          <View style={styles.quizStat}>
            <Text style={[styles.quizStatValue, styles.best]}>{formatPercent(attempt.best_score)}</Text>
            <Text style={styles.quizStatLabel}>Skor terbaik</Text>
          </View>
          <View style={styles.quizStat}>
            <Text style={styles.quizStatValue}>{attempt.attempt_count}×</Text>
            <Text style={styles.quizStatLabel}>Percobaan</Text>
          </View>
        </View>
      ) : (
        <Text style={styles.quizMeta}>Uji pemahamanmu setelah mempelajari materi. Nilai dan pembahasan langsung muncul.</Text>
      )}

      <Button
        title={isAdmin ? 'Pratinjau Latihan' : attempt ? 'Ulangi Latihan' : 'Mulai Latihan'}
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
    </View>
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
    setError(null);
    try {
      setDetail(await getLibraryTopicDetail(topicId));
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
        <Text style={pustakaStyles.error}>{error}</Text>
        <Button title="Coba lagi" variant="outline" onPress={load} />
      </Screen>
    );
  }

  const { topic, items, questionCount, attempt } = detail;
  const doneCount = items.filter((item) => item.is_completed).length;
  const nextId = items.find((item) => !item.is_completed)?.id;
  const presentTypes = LIBRARY_TYPES.filter((type) => items.some((item) => item.type === type));
  const shown = filter === ALL ? items : items.filter((item) => item.type === filter);

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <StepHeader step={`Topik ${detail.position}/${detail.total}`} />
      <View style={styles.titleRow}>
        <Text style={[pustakaStyles.title, styles.titleText]}>{topic.title}</Text>
        {!topic.is_published ? <Badge label="Draf" tone="cream" /> : null}
      </View>
      <Text style={pustakaStyles.subtitle}>{topic.subject}</Text>
      {topic.description ? <Text style={styles.description}>{topic.description}</Text> : null}

      {items.length ? (
        <View style={styles.progress}>
          <View style={styles.progressHead}>
            <Text style={styles.progressLabel}>Progres topik</Text>
            <Text style={styles.progressValue}>
              {doneCount}/{items.length} selesai
            </Text>
          </View>
          <ProgressBar value={doneCount / items.length} style={styles.progressBar} />
        </View>
      ) : null}

      {error ? <Text style={pustakaStyles.error}>{error}</Text> : null}

      <Text style={pustakaStyles.sectionTitle}>Materi</Text>
      {presentTypes.length > 1 ? (
        <ChoiceChips
          options={[
            { value: ALL, label: `Semua (${items.length})` },
            ...presentTypes.map((type) => ({
              value: type,
              label: `${LIBRARY_TYPE_LABELS[type]} (${items.filter((item) => item.type === type).length})`,
            })),
          ]}
          value={filter}
          onChange={setFilter}
        />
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
          variant="outline"
          onPress={() => navigation.navigate(ROUTES.KELOLA_TOPIK, { topicId: topic.id })}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  titleText: { flex: 1 },
  description: { fontSize: fontSize.body, color: colors.text, lineHeight: 21, marginTop: spacing.md },

  progress: { backgroundColor: colors.primarySoft, borderRadius: radius.lg, padding: spacing.md, marginVertical: spacing.lg },
  progressHead: { flexDirection: 'row', justifyContent: 'space-between' },
  progressLabel: { fontSize: fontSize.caption + 1, color: colors.primaryDark },
  progressValue: { fontSize: fontSize.caption + 1, fontWeight: '700', color: colors.text },
  progressBar: { marginTop: spacing.sm },

  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm + 2,
    backgroundColor: colors.background,
  },
  itemNext: { backgroundColor: colors.violetSoft, borderColor: colors.violetSoft },
  itemDone: { backgroundColor: colors.mint, borderColor: colors.mint },
  itemText: { flex: 1 },
  itemTitle: { fontSize: fontSize.body + 1, fontWeight: '700', color: colors.text, marginTop: 2 },

  quiz: {
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  quizHead: { flexDirection: 'row', alignItems: 'center' },
  quizIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  quizText: { flex: 1 },
  quizTitle: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.text, marginTop: 2 },
  quizMeta: { fontSize: fontSize.caption + 1, color: colors.textMuted, lineHeight: 19, marginTop: spacing.sm },
  quizStats: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  quizStat: { flex: 1, alignItems: 'center', backgroundColor: colors.background, borderRadius: radius.md, paddingVertical: spacing.sm },
  quizStatValue: { fontSize: fontSize.title, fontWeight: '700', color: colors.text },
  best: { color: colors.successDark },
  quizStatLabel: { fontSize: fontSize.caption - 1, color: colors.textMuted, marginTop: 2 },
  quizButton: { marginTop: spacing.md, marginBottom: spacing.sm },
});
