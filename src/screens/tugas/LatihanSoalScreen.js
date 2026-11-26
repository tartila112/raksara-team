// Latihan Soal — mengerjakan soal pilihan ganda satu per satu, lalu dinilai otomatis di server.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// route.params: { assignmentId }
// Guru membuka layar yang sama sebagai pratinjau (tanpa tombol kumpul).
// Baris bulatan nomor di atas: lompat ke soal mana saja; bulatan terisi = sudah dijawab.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Button, Card, EmptyState, InfoBox, LoadingView, ProgressBar, Screen, StepHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { getAssignmentDetail, getQuestions, submitLatihan } from '../../services/tugas';
import { colors, fonts, fontSize, gradients, radius, shadow, spacing } from '../../theme';
import { playFeedback } from '../../lib/feedback';
import { confirmAction } from '../../lib/dialog';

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

export default function LatihanSoalScreen({ navigation, route }) {
  const { assignmentId } = route.params ?? {};
  const { role } = useAuth();
  const isPreview = role === 'guru';
  const [data, setData] = useState(null); // { assignment, questions }
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0); // dinaikkan oleh tombol "Coba lagi"
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [fade] = useState(() => new Animated.Value(1));
  const submitted = useRef(false);

  useEffect(() => {
    let active = true;
    Promise.all([getAssignmentDetail(assignmentId), getQuestions(assignmentId)])
      .then(([detail, questions]) => {
        if (!active) return;
        setData({ assignment: detail.assignment, questions });
        setError(null);
      })
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [assignmentId, attempt]);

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
          cancelLabel: 'Lanjut mengerjakan',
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
      await submitLatihan(assignmentId, answers);
      playFeedback('latihan');
      submitted.current = true;
      navigation.replace(ROUTES.HASIL_LATIHAN, { assignmentId });
    } catch (e) {
      setError(e.message);
      setSubmitting(false);
    }
  }

  function handleNext() {
    const questions = data.questions;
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
      confirmAction({
        title: 'Masih ada soal kosong',
        message: `${unanswered} soal belum dijawab dan akan dihitung salah. Tetap kumpulkan?`,
        confirmLabel: 'Kumpulkan',
        cancelLabel: 'Periksa lagi',
        destructive: false,
      }).then((ok) => ok && submit());
    } else {
      submit();
    }
  }

  if (!data && !error) return <LoadingView />;

  if (!data) {
    return (
      <Screen>
        <StepHeader />
        <EmptyState title="Latihan gagal dimuat" message={error} mood="sad" />
        <Button title="Coba lagi" variant="secondary" onPress={() => setAttempt((value) => value + 1)} />
      </Screen>
    );
  }

  const { assignment, questions } = data;
  if (!questions.length) {
    return (
      <Screen>
        <StepHeader />
        <EmptyState title="Belum ada soal" message="Guru belum menambahkan soal untuk latihan ini." />
      </Screen>
    );
  }

  const question = questions[index];
  const isLast = index === questions.length - 1;
  const answeredCount = questions.filter((item) => answers[item.id]).length;
  const subtitle = [assignment.class?.subject, assignment.material?.title ?? assignment.title].filter(Boolean).join(' · ');

  const footer = (
    <View style={styles.actions}>
      {index > 0 ? (
        <Button title="Sebelumnya" variant="secondary" onPress={() => goTo(index - 1)} style={styles.prev} />
      ) : null}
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
      <Text style={styles.title}>{isPreview ? 'Pratinjau Soal' : 'Latihan Soal'}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>

      <View style={styles.progressRow}>
        <ProgressBar value={answeredCount / questions.length} style={styles.progress} />
        <Text style={styles.progressText}>
          {answeredCount}/{questions.length} dijawab
        </Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dotsScroll} contentContainerStyle={styles.dots}>
        {questions.map((item, itemIndex) => {
          const current = itemIndex === index;
          const answered = Boolean(answers[item.id]);
          return (
            <Pressable
              key={item.id}
              onPress={() => goTo(itemIndex)}
              accessibilityRole="button"
              accessibilityLabel={`Soal ${itemIndex + 1}${answered ? ', sudah dijawab' : ''}`}
              style={[styles.dot, answered && styles.dotAnswered, current && styles.dotCurrent]}
            >
              <Text style={[styles.dotText, (answered || current) && styles.dotTextOn, current && styles.dotTextCurrent]}>
                {itemIndex + 1}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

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
    backgroundColor: colors.peach,
    marginBottom: spacing.sm,
  },
  questionBadgeText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, color: '#B5541C' },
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