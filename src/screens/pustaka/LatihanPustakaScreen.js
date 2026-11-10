// Latihan Pustaka — mengerjakan latihan soal satu topik pustaka, dinilai otomatis di server.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// route.params: { topicId }
// Admin membuka layar yang sama sebagai pratinjau (tanpa tombol kumpul).
// Baris bulatan nomor di atas: lompat ke soal mana saja; bulatan terisi = sudah dijawab.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Button, Card, EmptyState, InfoBox, LoadingView, ProgressBar, Screen, StepHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { getLibraryQuestions, getLibraryTopic, submitLibraryQuiz } from '../../services/pustaka';
import { colors, fonts, fontSize, gradients, radius, shadow, spacing } from '../../theme';
import { confirmAction } from './PustakaParts';
import { playFeedback } from '../../lib/feedback';

function OptionRow({ option, selected, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.option, selected && styles.optionSelected, pressed && styles.pressed]}
    >
      {selected ? (
        <LinearGradient colors={gradients.violet} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.optionKey}>
          <Text style={[styles.optionKeyText, styles.optionKeyTextSelected]}>{option.key}</Text>
        </LinearGradient>
      ) : (
        <View style={styles.optionKey}>
          <Text style={styles.optionKeyText}>{option.key}</Text>
        </View>
      )}
      <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{option.text}</Text>
      {selected ? <Ionicons name="checkmark-circle" size={20} color={colors.primary} /> : null}
    </Pressable>
  );
}

function QuestionDots({ questions, answers, index, onSelect }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dotsScroll} contentContainerStyle={styles.dots}>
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
            <Text style={[styles.dotText, (answered || current) && styles.dotTextOn, current && styles.dotTextCurrent]}>
              {number + 1}
            </Text>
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
  const [fade] = useState(() => new Animated.Value(1));
  const submitted = useRef(false);

  const load = useCallback(async () => {
    try {
      const [topic, questions] = await Promise.all([getLibraryTopic(topicId), getLibraryQuestions(topicId)]);
      setData({ topic, questions });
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

  // Pindah soal dengan efek memudar singkat.
  function goTo(nextIndex) {
    fade.setValue(0);
    setIndex(nextIndex);
    Animated.timing(fade, { toValue: 1, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }

  function choose(questionId, key) {
    Haptics.selectionAsync().catch(() => {});
    setAnswers((current) => ({ ...current, [questionId]: key }));
  }

  async function submit() {
    setSubmitting(true);
    try {
      await submitLibraryQuiz(topicId, answers);
      playFeedback('latihan');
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
      goTo(index + 1);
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
        goTo(questions.findIndex((question) => !answers[question.id]));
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
        <EmptyState title="Latihan gagal dimuat" message={error} mood="sad" />
        <Button title="Coba lagi" variant="secondary" onPress={load} />
      </Screen>
    );
  }

  const { topic, questions } = data;
  if (!questions.length) {
    return (
      <Screen>
        <StepHeader />
        <EmptyState title="Belum ada soal" message="Soal latihan untuk topik ini sedang disiapkan." />
      </Screen>
    );
  }

  const question = questions[index];
  const isLast = index === questions.length - 1;
  const answeredCount = questions.filter((item) => answers[item.id]).length;

  const footer = (
    <View style={styles.actions}>
      {index > 0 ? <Button title="Sebelumnya" variant="secondary" onPress={() => goTo(index - 1)} style={styles.prev} /> : null}
      <Button
        title={isLast ? (isPreview ? 'Selesai Pratinjau' : 'Kumpulkan') : 'Lanjut'}
        icon={isLast ? 'checkmark' : 'arrow-forward'}
        onPress={handleNext}
        loading={submitting}
        style={styles.next}
      />
    </View>
  );

  return (
    <Screen footer={footer}>
      <StepHeader step={`Soal ${index + 1}/${questions.length}`} />
      <Text style={styles.title}>{isPreview ? 'Pratinjau Latihan' : 'Latihan Soal'}</Text>
      <Text style={styles.subtitle}>
        {topic.subject} · {topic.title}
      </Text>

      <View style={styles.progressRow}>
        <ProgressBar value={answeredCount / questions.length} style={styles.progress} />
        <Text style={styles.progressText}>
          {answeredCount}/{questions.length} dijawab
        </Text>
      </View>
      <QuestionDots questions={questions} answers={answers} index={index} onSelect={goTo} />

      <Animated.View style={{ opacity: fade }}>
        <Card style={styles.question}>
          <View style={styles.questionBadge}>
            <Text style={styles.questionBadgeText}>Soal {index + 1}</Text>
          </View>
          <Text style={styles.questionText}>{question.question_text}</Text>
        </Card>

        {question.options.map((option) => (
          <OptionRow
            key={option.key}
            option={option}
            selected={answers[question.id] === option.key}
            onPress={() => choose(question.id, option.key)}
          />
        ))}
      </Animated.View>

      {error ? <InfoBox tone="rose" message={error} style={styles.topGap} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pressed: { transform: [{ scale: 0.98 }] },
  topGap: { marginTop: spacing.md },
  title: { fontFamily: fonts.black, fontSize: fontSize.heading, color: colors.text },
  subtitle: { fontFamily: fonts.semibold, fontSize: fontSize.caption + 1, color: colors.textMuted, marginTop: 2 },

  progressRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  progress: { flex: 1 },
  progressText: { fontFamily: fonts.bold, fontSize: fontSize.caption, color: colors.primaryDark },

  dotsScroll: { flexGrow: 0, marginHorizontal: -spacing.lg, marginTop: spacing.md, marginBottom: spacing.md },
  dots: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  dot: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.lavenderBorder,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotAnswered: { backgroundColor: colors.lavender, borderColor: colors.lavender },
  dotCurrent: { backgroundColor: colors.primary, borderColor: colors.primary },
  dotText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption, color: colors.textMuted },
  dotTextOn: { color: colors.primaryDark },
  dotTextCurrent: { color: colors.white },

  question: { paddingTop: spacing.md },
  questionBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.sky,
    marginBottom: spacing.sm,
  },
  questionBadgeText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, color: colors.skyText },
  questionText: { fontFamily: fonts.bold, fontSize: fontSize.body + 2, color: colors.text, lineHeight: 25 },

  option: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#F1ECFB',
    borderRadius: radius.lg,
    padding: spacing.md - 2,
    marginBottom: spacing.sm + 2,
    backgroundColor: colors.white,
    ...shadow.soft,
    shadowOpacity: 0.06,
  },
  optionSelected: { backgroundColor: '#F7F3FF', borderColor: colors.primary },
  optionKey: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  optionKeyText: { fontFamily: fonts.black, fontSize: fontSize.body, color: colors.primaryDark },
  optionKeyTextSelected: { color: colors.white },
  optionText: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.body, color: colors.text, lineHeight: 21 },
  optionTextSelected: { fontFamily: fonts.bold, color: colors.primaryDark },

  actions: { flexDirection: 'row', gap: spacing.sm },
  prev: { flex: 1 },
  next: { flex: 1.6 },
});