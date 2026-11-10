// Hasil Latihan Pustaka — skor, jumlah benar/salah, dan pembahasan tiap soal.
// Pemilik: PJ-2.
// route.params: { topicId }
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Button, ChoiceChips, LoadingView, Screen, StepHeader } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { getLibraryQuestionsWithAnswers, getLibraryTopic, getMyLibraryAttempt, gradeAnswers } from '../../services/pustaka';
import { scoreLabel } from '../../services/tugas';
import { colors, fontSize, radius, spacing } from '../../theme';
import { formatPercent, pustakaStyles } from './PustakaParts';

function AnswerRow({ number, item, open, onToggle }) {
  const { question, answer, correct } = item;
  const textOf = (key) => question.options.find((option) => option.key === key)?.text;
  return (
    <View style={styles.answer}>
      <Pressable onPress={onToggle} style={styles.answerHead} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <View style={styles.answerLeft}>
          <Ionicons name={correct ? 'checkmark-circle' : 'close-circle'} size={18} color={correct ? colors.successDark : colors.danger} />
          <Text style={styles.answerLabel}>Soal {number}</Text>
        </View>
        <View style={styles.answerRight}>
          <Text style={[styles.answerResult, correct ? styles.correct : styles.wrong]}>{correct ? 'Benar' : 'Salah'}</Text>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textMuted} />
        </View>
      </Pressable>
      {open ? (
        <View style={styles.discussion}>
          <Text style={styles.discussionQuestion}>{question.question_text}</Text>
          <Text style={styles.discussionLine}>Jawabanmu: {answer ? `${answer}. ${textOf(answer) ?? ''}` : 'Tidak dijawab'}</Text>
          <Text style={[styles.discussionLine, styles.correct]}>
            Kunci: {question.correct_option}. {textOf(question.correct_option) ?? ''}
          </Text>
          {question.explanation ? <Text style={styles.explanation}>{question.explanation}</Text> : null}
        </View>
      ) : null}
    </View>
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
    setError(null);
    try {
      const [topic, attempt] = await Promise.all([getLibraryTopic(topicId), getMyLibraryAttempt(topicId)]);
      if (!attempt) throw new Error('Latihan ini belum kamu kerjakan.');
      const questions = await getLibraryQuestionsWithAnswers(topicId);
      setData({ topic, attempt, result: gradeAnswers(questions, attempt.answers) });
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
        <Text style={pustakaStyles.title}>Hasil Latihan</Text>
        <Text style={[pustakaStyles.error, styles.topGap]}>{error}</Text>
        <Button title="Kerjakan Latihan" onPress={() => navigation.replace(ROUTES.LATIHAN_PUSTAKA, { topicId })} />
      </Screen>
    );
  }

  const { topic, attempt, result } = data;
  const passed = Number(attempt.score) >= 70;
  const shown = result.items
    .map((item, index) => ({ ...item, number: index + 1 }))
    .filter((item) => filter === 'semua' || (filter === 'salah' ? !item.correct : item.correct));

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <StepHeader />
      <Text style={pustakaStyles.title}>Hasil Latihan</Text>
      <Text style={[pustakaStyles.subtitle, styles.subtitle]}>
        {topic.subject} · {topic.title}
      </Text>

      <View style={[styles.scoreCard, passed ? styles.scorePass : styles.scoreRetry]}>
        <Text style={styles.scoreValue}>{formatPercent(attempt.score)}</Text>
        <Text style={styles.scoreLabel}>{scoreLabel(Number(attempt.score))}</Text>
        <Text style={styles.scoreMeta}>
          Skor terbaik {formatPercent(attempt.best_score)} · percobaan ke-{attempt.attempt_count}
        </Text>
      </View>
      <View style={styles.counts}>
        <View style={[styles.count, styles.countCorrect]}>
          <Text style={styles.countText}>Benar {result.correctCount}</Text>
        </View>
        <View style={[styles.count, styles.countWrong]}>
          <Text style={styles.countText}>Salah {result.wrongCount}</Text>
        </View>
      </View>

      {!passed ? (
        <Text style={styles.tip}>Tips: pelajari lagi materi topik ini, lalu ulangi latihan untuk menaikkan skor terbaikmu.</Text>
      ) : null}

      <Text style={pustakaStyles.sectionTitle}>Pembahasan</Text>
      <ChoiceChips
        options={[
          { value: 'semua', label: 'Semua' },
          { value: 'salah', label: `Salah (${result.wrongCount})` },
          { value: 'benar', label: `Benar (${result.correctCount})` },
        ]}
        value={filter}
        onChange={setFilter}
      />
      {shown.map((item) => (
        <AnswerRow
          key={item.question.id}
          number={item.number}
          item={item}
          open={openId === item.question.id}
          onToggle={() => setOpenId(openId === item.question.id ? null : item.question.id)}
        />
      ))}

      <View style={styles.actions}>
        <Button
          title="Ulangi Latihan"
          onPress={() => navigation.replace(ROUTES.LATIHAN_PUSTAKA, { topicId })}
          style={pustakaStyles.gap}
        />
        <Button
          title="Kembali ke Topik"
          variant="outline"
          onPress={() => navigation.navigate(ROUTES.DETAIL_TOPIK, { topicId })}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topGap: { marginTop: spacing.md },
  subtitle: { marginBottom: spacing.lg },
  scoreCard: { alignItems: 'center', borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.sm + 2 },
  scorePass: { backgroundColor: colors.mint, borderColor: colors.mintBorder },
  scoreRetry: { backgroundColor: colors.primarySoft, borderColor: colors.lavenderBorder },
  scoreValue: { fontSize: fontSize.heading + 16, fontWeight: '700', color: colors.text },
  scoreLabel: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.primaryDark, marginTop: spacing.xs },
  scoreMeta: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: spacing.xs },
  counts: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  count: { flex: 1, alignItems: 'center', borderRadius: radius.md, paddingVertical: spacing.sm + 2 },
  countCorrect: { backgroundColor: colors.mint },
  countWrong: { backgroundColor: colors.rose },
  countText: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  tip: { fontSize: fontSize.caption + 1, color: colors.textMuted, lineHeight: 19, marginBottom: spacing.lg },

  answer: { borderBottomWidth: 1, borderBottomColor: colors.border },
  answerHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.md },
  answerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  answerLabel: { fontSize: fontSize.body, color: colors.text },
  answerRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  answerResult: { fontSize: fontSize.body, fontWeight: '600' },
  correct: { color: colors.successDark },
  wrong: { color: colors.danger },
  discussion: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  discussionQuestion: { fontSize: fontSize.body, color: colors.text, lineHeight: 20, marginBottom: spacing.sm },
  discussionLine: { fontSize: fontSize.caption + 1, color: colors.text, marginTop: 2 },
  explanation: { fontSize: fontSize.caption + 1, color: colors.textMuted, lineHeight: 19, marginTop: spacing.sm },

  actions: { marginTop: spacing.lg },
});
