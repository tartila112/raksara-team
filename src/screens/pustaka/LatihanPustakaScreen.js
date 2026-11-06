// Latihan Pustaka — mengerjakan latihan soal satu topik pustaka, dinilai otomatis di server.
// Pemilik: PJ-2.
// route.params: { topicId }
// Admin membuka layar yang sama sebagai pratinjau (tanpa tombol kumpul).
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Button, EmptyState, LoadingView, ProgressBar, Screen, StepHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { getLibraryQuestions, getLibraryTopic, submitLibraryQuiz } from '../../services/pustaka';
import { colors, fontSize, radius, spacing } from '../../theme';
import { confirmAction, pustakaStyles } from './PustakaParts';

function OptionRow({ option, selected, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.option, selected && styles.optionSelected, pressed && pustakaStyles.pressed]}
    >
      <View style={[styles.optionKey, selected && styles.optionKeySelected]}>
        <Text style={[styles.optionKeyText, selected && styles.optionKeyTextSelected]}>{option.key}</Text>
      </View>
      <Text style={styles.optionText}>{option.text}</Text>
    </Pressable>
  );
}

// Nomor soal di atas: ketuk untuk lompat. Terisi = sudah dijawab, bergaris = soal yang dibuka.
function QuestionDots({ questions, answers, index, onSelect }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dots}>
      {questions.map((question, number) => {
        const answered = Boolean(answers[question.id]);
        const current = number === index;
        return (
          <Pressable
            key={question.id}
            onPress={() => onSelect(number)}
            accessibilityRole="button"
            accessibilityLabel={`Soal ${number + 1}${answered ? ', sudah dijawab' : ''}`}
            style={[styles.dot, answered && styles.dotAnswered, current && styles.dotCurrent]}
          >
            <Text style={[styles.dotText, answered && styles.dotTextAnswered]}>{number + 1}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export default function LatihanPustakaScreen({ navigation, route }) {
  const { topicId } = route.params ?? {};
  const { role } = useAuth();
  const isPreview = role === 'admin';
  const [data, setData] = useState(null); // { topic, questions }
  const [error, setError] = useState(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const submitted = useRef(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [topic, questions] = await Promise.all([getLibraryTopic(topicId), getLibraryQuestions(topicId)]);
      setData({ topic, questions });
    } catch (e) {
      setError(e.message);
    }
  }, [topicId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // Keluar di tengah latihan: minta konfirmasi supaya jawaban tidak hilang tanpa sengaja.
  useEffect(
    () =>
      navigation.addListener('beforeRemove', (event) => {
        if (isPreview || submitted.current || Object.keys(answers).length === 0) return;
        event.preventDefault();
        confirmAction({
          title: 'Keluar dari latihan?',
          message: 'Jawaban yang sudah kamu pilih belum dikumpulkan dan akan hilang.',
          confirmLabel: 'Keluar',
        }).then((ok) => ok && navigation.dispatch(event.data.action));
      }),
    [navigation, answers, isPreview]
  );

  async function submit() {
    setSubmitting(true);
    try {
      await submitLibraryQuiz(topicId, answers);
      submitted.current = true;
      navigation.replace(ROUTES.HASIL_LATIHAN_PUSTAKA, { topicId });
    } catch (e) {
      setError(e.message);
      setSubmitting(false);
    }
  }

  async function handleNext() {
    const { questions } = data;
    if (index < questions.length - 1) {
      setIndex(index + 1);
      return;
    }
    if (isPreview) {
      navigation.goBack();
      return;
    }
    const unanswered = questions.filter((question) => !answers[question.id]).length;
    if (unanswered) {
      const ok = await confirmAction({
        title: 'Masih ada soal kosong',
        message: `${unanswered} soal belum dijawab dan akan dihitung salah. Tetap kumpulkan?`,
        confirmLabel: 'Kumpulkan',
        destructive: false,
      });
      if (!ok) {
        setIndex(questions.findIndex((question) => !answers[question.id]));
        return;
      }
    }
    submit();
  }

  if (!data && !error) return <LoadingView />;

  if (!data) {
    return (
      <Screen>
        <StepHeader />
        <Text style={pustakaStyles.title}>Latihan Soal</Text>
        <Text style={[pustakaStyles.error, styles.topGap]}>{error}</Text>
        <Button title="Coba lagi" variant="outline" onPress={load} />
      </Screen>
    );
  }

  const { topic, questions } = data;
  if (!questions.length) {
    return (
      <Screen>
        <StepHeader />
        <Text style={pustakaStyles.title}>Latihan Soal</Text>
        <EmptyState title="Belum ada soal" message="Soal latihan untuk topik ini sedang disiapkan." />
      </Screen>
    );
  }

  const question = questions[index];
  const isLast = index === questions.length - 1;
  const answeredCount = questions.filter((item) => answers[item.id]).length;

  return (
    <Screen>
      <StepHeader step={`Soal ${index + 1}/${questions.length}`} />
      <Text style={pustakaStyles.title}>{isPreview ? 'Pratinjau Latihan' : 'Latihan Soal'}</Text>
      <Text style={pustakaStyles.subtitle}>
        {topic.subject} · {topic.title}
      </Text>
      <ProgressBar value={answeredCount / questions.length} style={styles.progress} />
      <QuestionDots questions={questions} answers={answers} index={index} onSelect={setIndex} />

      <View style={styles.question}>
        <Text style={styles.questionText}>{question.question_text}</Text>
      </View>

      {question.options.map((option) => (
        <OptionRow
          key={option.key}
          option={option}
          selected={answers[question.id] === option.key}
          onPress={() => setAnswers((current) => ({ ...current, [question.id]: option.key }))}
        />
      ))}

      <View style={pustakaStyles.spacer} />
      {error ? <Text style={pustakaStyles.error}>{error}</Text> : null}

      <View style={styles.actions}>
        {index > 0 ? <Button title="Sebelumnya" variant="outline" onPress={() => setIndex(index - 1)} style={styles.prev} /> : null}
        <Button
          title={isLast ? (isPreview ? 'Selesai Pratinjau' : 'Kumpulkan Jawaban') : 'Lanjut'}
          onPress={handleNext}
          loading={submitting}
          style={styles.next}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topGap: { marginTop: spacing.md },
  progress: { marginTop: spacing.md, marginBottom: spacing.sm },
  dots: { gap: spacing.xs + 2, paddingVertical: spacing.sm, marginBottom: spacing.md },
  dot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotAnswered: { backgroundColor: colors.violet, borderColor: colors.violet },
  dotCurrent: { borderWidth: 2, borderColor: colors.dark },
  dotText: { fontSize: fontSize.caption, fontWeight: '700', color: colors.text },
  dotTextAnswered: { color: colors.background },
  question: { backgroundColor: colors.periwinkle, borderRadius: radius.lg, padding: spacing.md + 2, marginBottom: spacing.md },
  questionText: { fontSize: fontSize.body + 1, color: colors.text, lineHeight: 22 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    borderRadius: radius.md + 2,
    padding: spacing.md,
    marginBottom: spacing.sm + 2,
    backgroundColor: colors.background,
  },
  optionSelected: { backgroundColor: colors.violetSoft, borderColor: colors.violet, borderWidth: 1.5 },
  optionKey: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  optionKeySelected: { backgroundColor: colors.violet },
  optionKeyText: { fontSize: fontSize.caption, fontWeight: '700', color: colors.text },
  optionKeyTextSelected: { color: colors.background },
  optionText: { flex: 1, fontSize: fontSize.body, color: colors.text },
  actions: { flexDirection: 'row', gap: spacing.sm },
  prev: { flex: 1 },
  next: { flex: 2, borderRadius: radius.pill },
});
