// Hasil Latihan Pustaka — skor, jumlah benar/salah, dan pembahasan tiap soal.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// route.params: { topicId }
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, EmptyState, LoadingView, Mascot, ProgressRing, Screen, StepHeader } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { KKM_PERCENT } from '../../services/progres';
import { getLibraryQuestionsWithAnswers, getLibraryTopic, getMyLibraryAttempt, gradeAnswers } from '../../services/pustaka';
import { scoreLabel } from '../../services/tugas';
import { colors, fonts, fontSize, gradients, radius, shadow, spacing } from '../../theme';
import { formatPercent, pustakaStyles } from './PustakaParts';

function AnswerRow({ number, item, open, onToggle }) {
  const { question, answer, correct } = item;
  const textOf = (key) => question.options.find((option) => option.key === key)?.text;
  return (
    <Card style={styles.answer}>
      <Pressable onPress={onToggle} style={styles.answerHead} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <View style={[styles.answerIcon, correct ? styles.answerIconCorrect : styles.answerIconWrong]}>
          <Ionicons name={correct ? 'checkmark' : 'close'} size={16} color={colors.white} />
        </View>
        <Text style={styles.answerLabel}>Soal {number}</Text>
        <Text style={[styles.answerResult, correct ? styles.correct : styles.wrong]}>{correct ? 'Benar' : 'Salah'}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textMuted} />
      </Pressable>
      {open ? (
        <View style={styles.discussion}>
          <Text style={styles.discussionQuestion}>{question.question_text}</Text>
          <View style={[styles.line, correct ? styles.lineCorrect : styles.lineWrong]}>
            <Text style={styles.lineLabel}>Jawabanmu</Text>
            <Text style={styles.lineText}>{answer ? `${answer}. ${textOf(answer) ?? ''}` : 'Tidak dijawab'}</Text>
          </View>
          {!correct ? (
            <View style={[styles.line, styles.lineCorrect]}>
              <Text style={styles.lineLabel}>Kunci jawaban</Text>
              <Text style={styles.lineText}>
                {question.correct_option}. {textOf(question.correct_option) ?? ''}
              </Text>
            </View>
          ) : null}
          {question.explanation ? (
            <View style={styles.explanationBox}>
              <Ionicons name="bulb" size={14} color="#E0A000" />
              <Text style={styles.explanation}>{question.explanation}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

export default function HasilLatihanPustakaScreen({ navigation, route }) {
  const { topicId } = route.params ?? {};
  const [data, setData] = useState(null); // { topic, attempt, result }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [filter, setFilter] = useState('semua');

  const load = useCallback(async () => {
    try {
      const [topic, attempt] = await Promise.all([getLibraryTopic(topicId), getMyLibraryAttempt(topicId)]);
      if (!attempt) throw new Error('Latihan ini belum kamu kerjakan.');
      const questions = await getLibraryQuestionsWithAnswers(topicId);
      setData({ topic, attempt, result: gradeAnswers(questions, attempt.answers) });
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

  if (!data && !error) return <LoadingView />;

  if (!data) {
    return (
      <Screen>
        <StepHeader />
        <EmptyState title="Hasil belum ada" message={error} />
        <Button title="Kerjakan Latihan" icon="play" onPress={() => navigation.replace(ROUTES.LATIHAN_PUSTAKA, { topicId })} />
      </Screen>
    );
  }

  const { topic, attempt, result } = data;
  const score = Number(attempt.score);
  const passed = score >= KKM_PERCENT;
  const shown = result.items
    .map((item, index) => ({ ...item, number: index + 1 }))
    .filter((item) => filter === 'semua' || (filter === 'salah' ? !item.correct : item.correct));
  const filters = [
    { value: 'semua', label: 'Semua' },
    { value: 'salah', label: `Salah (${result.wrongCount})` },
    { value: 'benar', label: `Benar (${result.correctCount})` },
  ];

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <StepHeader step="Hasil" />

      <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View style={[styles.circle, styles.circleBig]} />
        <View style={styles.heroTop}>
          <View style={styles.heroText}>
            <Text style={styles.heroTitle}>{passed ? 'Kerja bagus!' : 'Ayo coba lagi!'}</Text>
            <Text style={styles.heroSub} numberOfLines={2}>
              {topic.subject} · {topic.title}
            </Text>
            <View style={styles.levelPill}>
              <Text style={styles.levelText}>{scoreLabel(score)}</Text>
            </View>
          </View>
          <Mascot size={96} mood={passed ? 'celebrate' : 'think'} />
        </View>

        <View style={styles.scoreRow}>
          <View style={styles.ringWrap}>
            <ProgressRing value={score / 100} size={92} stroke={10}>
              <Text style={styles.ringScore}>{formatPercent(attempt.score)}</Text>
              <Text style={styles.ringMax}>/ 100</Text>
            </ProgressRing>
          </View>
          <View style={styles.counts}>
            <View style={styles.count}>
              <Ionicons name="checkmark-circle" size={18} color={colors.successDark} />
              <Text style={[styles.countValue, styles.correct]}>{result.correctCount}</Text>
              <Text style={styles.countLabel}>Benar</Text>
            </View>
            <View style={styles.count}>
              <Ionicons name="close-circle" size={18} color={colors.danger} />
              <Text style={[styles.countValue, styles.wrong]}>{result.wrongCount}</Text>
              <Text style={styles.countLabel}>Salah</Text>
            </View>
          </View>
        </View>

        <View style={styles.bestRow}>
          <Ionicons name="trophy" size={14} color={colors.white} />
          <Text style={styles.bestText}>
            Skor terbaik {formatPercent(attempt.best_score)} · percobaan ke-{attempt.attempt_count}
          </Text>
        </View>
      </LinearGradient>

      {!passed ? (
        <View style={styles.tip}>
          <Ionicons name="bulb" size={16} color="#E0A000" />
          <Text style={styles.tipText}>Pelajari lagi materi topik ini, lalu ulangi latihan untuk menaikkan skor terbaikmu.</Text>
        </View>
      ) : null}

      <Text style={[pustakaStyles.sectionTitle, styles.section]}>Pembahasan</Text>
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

      {shown.length ? (
        shown.map((item) => (
          <AnswerRow
            key={item.question.id}
            number={item.number}
            item={item}
            open={openId === item.question.id}
            onToggle={() => setOpenId(openId === item.question.id ? null : item.question.id)}
          />
        ))
      ) : (
        <Text style={styles.emptyFilter}>Tidak ada soal di kategori ini.</Text>
      )}

      <View style={styles.actions}>
        <Button
          title="Ulangi Latihan"
          icon="refresh"
          onPress={() => navigation.replace(ROUTES.LATIHAN_PUSTAKA, { topicId })}
          style={pustakaStyles.gap}
        />
        <Button title="Kembali ke Topik" variant="secondary" onPress={() => navigation.navigate(ROUTES.DETAIL_TOPIK, { topicId })} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.xl, padding: spacing.lg, overflow: 'hidden', ...shadow.strong },
  circle: { position: 'absolute', borderRadius: radius.pill, backgroundColor: '#FFFFFF' },
  circleBig: { width: 170, height: 170, right: -60, top: -70, opacity: 0.14 },
  heroTop: { flexDirection: 'row', alignItems: 'center' },
  heroText: { flex: 1, paddingRight: spacing.sm },
  heroTitle: { fontFamily: fonts.black, fontSize: fontSize.heading, color: colors.white },
  heroSub: { fontFamily: fonts.semibold, fontSize: fontSize.caption + 1, color: 'rgba(255,255,255,0.9)', marginTop: 2 },
  levelPill: {
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  levelText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption, color: colors.white },

  scoreRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.md, gap: spacing.md },
  ringWrap: { padding: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.white },
  ringScore: { fontFamily: fonts.black, fontSize: fontSize.title + 1, color: colors.text },
  ringMax: { fontFamily: fonts.semibold, fontSize: 10.5, color: colors.textMuted, marginTop: -4 },
  counts: { flex: 1, gap: spacing.sm },
  count: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md - 2,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.white,
  },
  countValue: { fontFamily: fonts.black, fontSize: fontSize.subtitle + 1 },
  countLabel: { fontFamily: fonts.bold, fontSize: fontSize.caption + 1, color: colors.textMuted },
  bestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  bestText: { fontFamily: fonts.bold, fontSize: fontSize.caption, color: colors.white },

  tip: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    padding: spacing.sm + 4,
    borderRadius: radius.lg,
    backgroundColor: colors.cream,
  },
  tipText: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.caption + 1, color: colors.creamText, lineHeight: 19 },

  section: { marginTop: spacing.lg },
  filterScroll: { flexGrow: 0, marginHorizontal: -spacing.lg, marginBottom: spacing.md },
  filters: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  chip: { paddingVertical: spacing.xs + 3, paddingHorizontal: spacing.md, borderRadius: radius.pill },
  chipIdle: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.lavenderBorder },
  chipText: { fontFamily: fonts.bold, fontSize: fontSize.caption + 1, color: colors.text },
  chipTextActive: { color: colors.white },
  emptyFilter: { fontFamily: fonts.semibold, fontSize: fontSize.caption + 1, color: colors.textMuted, textAlign: 'center', paddingVertical: spacing.lg },

  answer: { paddingVertical: spacing.sm + 2, marginBottom: spacing.sm },
  answerHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  answerIcon: { width: 26, height: 26, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  answerIconCorrect: { backgroundColor: colors.success },
  answerIconWrong: { backgroundColor: colors.danger },
  answerLabel: { flex: 1, fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text },
  answerResult: { fontFamily: fonts.extrabold, fontSize: fontSize.caption + 1 },
  correct: { color: colors.successDark },
  wrong: { color: colors.danger },

  discussion: { marginTop: spacing.md },
  discussionQuestion: { fontFamily: fonts.semibold, fontSize: fontSize.body, color: colors.text, lineHeight: 21, marginBottom: spacing.sm },
  line: { borderRadius: radius.md, padding: spacing.sm + 2, marginTop: spacing.xs + 2 },
  lineCorrect: { backgroundColor: colors.mint },
  lineWrong: { backgroundColor: colors.rose },
  lineLabel: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, color: colors.textMuted },
  lineText: { fontFamily: fonts.bold, fontSize: fontSize.caption + 1, color: colors.text, marginTop: 1 },
  explanationBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: colors.cream,
  },
  explanation: { flex: 1, fontFamily: fonts.regular, fontSize: fontSize.caption + 1, color: colors.text, lineHeight: 19 },

  actions: { marginTop: spacing.lg },
});