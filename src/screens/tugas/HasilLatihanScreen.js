// Hasil Latihan — skor, jumlah benar/salah, dan pembahasan tiap soal.
// Pemilik: PJ-2.
// route.params: { assignmentId, submissionId? }
//   Siswa: tanpa submissionId → hasil milik sendiri (dibuka setelah Latihan Soal).
//   Guru:  dengan submissionId → hasil seorang siswa (dari Detail Penilaian).
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Button, LoadingView, Screen, StepHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { getAssignmentDetail, getQuestionsWithAnswers, getSubmission, gradeAnswers } from '../../services/tugas';
import { colors, fontSize, radius, spacing } from '../../theme';
import { ScreenTitle, formatScore, tugasStyles } from './TugasParts';

function AnswerRow({ number, item, open, onToggle }) {
  const { question, answer, correct } = item;
  const textOf = (key) => question.options.find((option) => option.key === key)?.text;
  return (
    <View style={styles.answer}>
      <Pressable onPress={onToggle} style={styles.answerHead} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Text style={styles.answerLabel}>Soal {number}</Text>
        <View style={styles.answerRight}>
          <Text style={[styles.answerResult, correct ? styles.correct : styles.wrong]}>{correct ? 'Benar' : 'Salah'}</Text>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textMuted} />
        </View>
      </Pressable>
      {open ? (
        <View style={styles.discussion}>
          <Text style={styles.discussionQuestion}>{question.question_text}</Text>
          <Text style={styles.discussionLine}>
            Jawabanmu: {answer ? `${answer}. ${textOf(answer) ?? ''}` : 'Tidak dijawab'}
          </Text>
          <Text style={[styles.discussionLine, styles.correct]}>
            Kunci: {question.correct_option}. {textOf(question.correct_option) ?? ''}
          </Text>
          {question.explanation ? <Text style={styles.explanation}>{question.explanation}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

export default function HasilLatihanScreen({ navigation, route }) {
  const { assignmentId, submissionId } = route.params ?? {};
  const { role } = useAuth();
  const isTeacher = role === 'guru';
  const [data, setData] = useState(null); // { assignment, submission, result, studentName }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [openId, setOpenId] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      let assignment;
      let submission;
      let studentName = null;
      if (submissionId) {
        const row = await getSubmission(submissionId);
        assignment = row.assignment;
        submission = row;
        studentName = row.student?.full_name;
      } else {
        const detail = await getAssignmentDetail(assignmentId);
        assignment = detail.assignment;
        submission = detail.submission;
      }
      if (!submission) throw new Error('Latihan ini belum dikerjakan.');
      const questions = await getQuestionsWithAnswers(assignment.id);
      setData({ assignment, submission, studentName, result: gradeAnswers(questions, submission.answers) });
    } catch (e) {
      setError(e.message);
    }
  }, [assignmentId, submissionId]);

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
        <ScreenTitle>Hasil Latihan</ScreenTitle>
        <Text style={tugasStyles.error}>{error}</Text>
        {!isTeacher && assignmentId ? (
          <Button title="Kerjakan Latihan" onPress={() => navigation.replace(ROUTES.LATIHAN_SOAL, { assignmentId })} />
        ) : null}
      </Screen>
    );
  }

  const { assignment, submission, result, studentName } = data;
  const materialId = assignment.material_id;

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <StepHeader />
      <ScreenTitle subtitle={[studentName, assignment.title].filter(Boolean).join(' · ')}>Hasil Latihan</ScreenTitle>

      <View style={styles.scoreCard}>
        <Text style={styles.scoreText}>
          Skor <Text style={styles.scoreValue}>{formatScore(submission.score)}</Text> / {formatScore(assignment.max_score)}
        </Text>
      </View>
      <View style={styles.counts}>
        <View style={styles.count}>
          <Text style={styles.countText}>Benar {result.correctCount}</Text>
        </View>
        <View style={styles.count}>
          <Text style={styles.countText}>Salah {result.wrongCount}</Text>
        </View>
      </View>

      <Text style={styles.section}>Ringkasan jawaban</Text>
      <Text style={styles.sectionHint}>Ketuk soal untuk melihat pembahasan.</Text>
      {result.items.map((item, index) => (
        <AnswerRow
          key={item.question.id}
          number={index + 1}
          item={item}
          open={openId === item.question.id}
          onToggle={() => setOpenId(openId === item.question.id ? null : item.question.id)}
        />
      ))}

      <View style={styles.actions}>
        {isTeacher ? (
          <Button title="Kembali" variant="outline" onPress={navigation.goBack} />
        ) : (
          <>
            <Button
              title="Ulangi Latihan"
              onPress={() => navigation.replace(ROUTES.LATIHAN_SOAL, { assignmentId: assignment.id })}
              style={styles.gap}
            />
            <Button
              title={materialId ? 'Kembali ke Materi' : 'Kembali ke Tugas'}
              variant="outline"
              onPress={() =>
                materialId
                  ? navigation.navigate(ROUTES.DETAIL_MATERI, { materialId })
                  : navigation.navigate(ROUTES.SISWA_TABS, { screen: ROUTES.DAFTAR_TUGAS })
              }
            />
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scoreCard: {
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    borderRadius: radius.lg,
    marginBottom: spacing.sm + 2,
  },
  scoreText: { fontSize: fontSize.subtitle, color: colors.textMuted },
  scoreValue: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  counts: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  count: { flex: 1, alignItems: 'center', backgroundColor: colors.lavender, borderRadius: radius.md, paddingVertical: spacing.sm + 2 },
  countText: { fontSize: fontSize.body, color: colors.text },

  section: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  sectionHint: { fontSize: fontSize.caption - 1, color: colors.textMuted, marginBottom: spacing.xs },
  answer: { borderBottomWidth: 1, borderBottomColor: colors.border },
  answerHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.md },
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
  gap: { marginBottom: spacing.sm + 2 },
});
