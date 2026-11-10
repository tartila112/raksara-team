// Latihan Soal — mengerjakan soal pilihan ganda satu per satu, lalu dinilai otomatis di server.
// Pemilik: PJ-2.
// route.params: { assignmentId }
// Guru membuka layar yang sama sebagai pratinjau (tanpa tombol kumpul).
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, EmptyState, LoadingView, ProgressBar, Screen, StepHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { getAssignmentDetail, getQuestions, submitLatihan } from '../../services/tugas';
import { colors, fontSize, radius, spacing } from '../../theme';
import { ScreenTitle, tugasStyles } from './TugasParts';

function OptionRow({ option, selected, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.option, selected && styles.optionSelected, pressed && styles.pressed]}
    >
      <View style={[styles.optionKey, selected && styles.optionKeySelected]}>
        <Text style={[styles.optionKeyText, selected && styles.optionKeyTextSelected]}>{option.key}</Text>
      </View>
      <Text style={styles.optionText}>{option.text}</Text>
    </Pressable>
  );
}

export default function LatihanSoalScreen({ navigation, route }) {
  const { assignmentId } = route.params ?? {};
  const { role } = useAuth();
  const isPreview = role === 'guru';
  const [data, setData] = useState(null); // { assignment, questions }
  const [error, setError] = useState(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const submitted = useRef(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [detail, questions] = await Promise.all([getAssignmentDetail(assignmentId), getQuestions(assignmentId)]);
      setData({ assignment: detail.assignment, questions });
    } catch (e) {
      setError(e.message);
    }
  }, [assignmentId]);

  useEffect(() => {
    load();
  }, [load]);

  // Keluar di tengah latihan: minta konfirmasi supaya jawaban tidak hilang tanpa sengaja.
  useEffect(
    () =>
      navigation.addListener('beforeRemove', (event) => {
        if (isPreview || submitted.current || Object.keys(answers).length === 0) return;
        event.preventDefault();
        Alert.alert('Keluar dari latihan?', 'Jawaban yang sudah kamu pilih belum dikumpulkan dan akan hilang.', [
          { text: 'Lanjut mengerjakan', style: 'cancel' },
          { text: 'Keluar', style: 'destructive', onPress: () => navigation.dispatch(event.data.action) },
        ]);
      }),
    [navigation, answers, isPreview]
  );

  async function submit() {
    setSubmitting(true);
    try {
      await submitLatihan(assignmentId, answers);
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
      setIndex(index + 1);
      return;
    }
    if (isPreview) {
      navigation.goBack();
      return;
    }
    const unanswered = questions.filter((question) => !answers[question.id]).length;
    if (unanswered) {
      Alert.alert('Masih ada soal kosong', `${unanswered} soal belum dijawab dan akan dihitung salah. Tetap kumpulkan?`, [
        { text: 'Periksa lagi', style: 'cancel' },
        { text: 'Kumpulkan', onPress: submit },
      ]);
    } else {
      submit();
    }
  }

  if (!data && !error) return <LoadingView />;

  if (!data) {
    return (
      <Screen>
        <StepHeader />
        <ScreenTitle>Latihan Soal</ScreenTitle>
        <Text style={tugasStyles.error}>{error}</Text>
        <Button title="Coba lagi" variant="outline" onPress={load} />
      </Screen>
    );
  }

  const { assignment, questions } = data;
  if (!questions.length) {
    return (
      <Screen>
        <StepHeader />
        <ScreenTitle>Latihan Soal</ScreenTitle>
        <EmptyState title="Belum ada soal" message="Guru belum menambahkan soal untuk latihan ini." />
      </Screen>
    );
  }

  const question = questions[index];
  const isLast = index === questions.length - 1;
  const subtitle = [assignment.class?.subject, assignment.material?.title ?? assignment.title].filter(Boolean).join(' · ');

  return (
    <Screen>
      <StepHeader step={`Soal ${index + 1}/${questions.length}`} />
      <Text style={styles.title}>{isPreview ? 'Pratinjau Soal' : 'Latihan Soal'}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      <ProgressBar value={(index + 1) / questions.length} style={styles.progress} />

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

      <View style={styles.spacer} />
      {error ? <Text style={tugasStyles.error}>{error}</Text> : null}

      <View style={styles.actions}>
        {index > 0 ? (
          <Button title="Sebelumnya" variant="outline" onPress={() => setIndex(index - 1)} style={styles.prev} />
        ) : null}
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
  pressed: { opacity: 0.75 },
  title: { fontSize: fontSize.heading + 2, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: fontSize.caption + 1, color: colors.textMuted, marginTop: spacing.sm },
  progress: { marginTop: spacing.md, marginBottom: spacing.lg },
  question: {
    backgroundColor: colors.periwinkle,
    borderRadius: radius.lg,
    padding: spacing.md + 2,
    marginBottom: spacing.md,
  },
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
  spacer: { flex: 1, minHeight: spacing.lg },
  actions: { flexDirection: 'row', gap: spacing.sm },
  prev: { flex: 1 },
  next: { flex: 2, borderRadius: radius.pill },
});
