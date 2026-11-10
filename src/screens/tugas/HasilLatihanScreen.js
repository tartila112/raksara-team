// Hasil Latihan — skor, jumlah benar/salah, dan pembahasan tiap soal.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// route.params: { assignmentId, submissionId? }
//   Siswa: tanpa submissionId → hasil milik sendiri (dibuka setelah Latihan Soal).
//   Guru:  dengan submissionId → hasil seorang siswa (dari Detail Penilaian).
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, EmptyState, LoadingView, Mascot, ProgressRing, Screen, SectionHeader, StepHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { KKM_PERCENT, scorePercent } from '../../services/progres';
import { getAssignmentDetail, getQuestionsWithAnswers, getSubmission, gradeAnswers, scoreLabel } from '../../services/tugas';
import { colors, fonts, fontSize, gradients, radius, shadow, spacing } from '../../theme';
import { formatScore } from './TugasParts';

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

export default function HasilLatihanScreen({ navigation, route }) {
  const { assignmentId, submissionId } = route.params ?? {};
  const { role } = useAuth();
  const isTeacher = role === 'guru';
  const [data, setData] = useState(null); // { assignment, submission, result, studentName }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [openId, setOpenId] = useState(null);

  const load = useCallback(async () => {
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
      setError(null);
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
        <EmptyState title="Hasil belum ada" message={error} />
        {!isTeacher && assignmentId ? (
          <Button
            title="Kerjakan Latihan"
            icon="play"
            onPress={() => navigation.replace(ROUTES.LATIHAN_SOAL, { assignmentId })}
          />
        ) : null}
      </Screen>
    );
  }

  const { assignment, submission, result, studentName } = data;
  const materialId = assignment.material_id;
  const percent = scorePercent(submission.score, assignment.max_score) ?? 0;
  const passed = percent >= KKM_PERCENT;
  const headline = isTeacher
    ? `Hasil ${studentName ?? 'siswa'}`
    : passed
      ? 'Kerja bagus!'
      : 'Ayo coba lagi!';

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <StepHeader step="Hasil" />

      <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View style={[styles.circle, styles.circleBig]} />
        <View style={styles.heroTop}>
          <View style={styles.heroText}>
            <Text style={styles.heroTitle}>{headline}</Text>
            <Text style={styles.heroSub} numberOfLines={2}>
              {assignment.title}
            </Text>
            <View style={styles.levelPill}>
              <Text style={styles.levelText}>{scoreLabel(percent)}</Text>
            </View>
          </View>
          <Mascot size={96} mood={passed ? 'celebrate' : 'think'} />
        </View>

        <View style={styles.scoreRow}>
          <View style={styles.ringWrap}>
            <ProgressRing value={percent / 100} size={92} stroke={10}>
              <Text style={styles.ringScore}>{formatScore(submission.score)}</Text>
              <Text style={styles.ringMax}>/ {formatScore(assignment.max_score)}</Text>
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
      </LinearGradient>

      <SectionHeader title="Pembahasan soal" />
      <Text style={styles.sectionHint}>Ketuk soal untuk melihat jawaban dan penjelasannya.</Text>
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
          <Button title="Kembali" variant="secondary" onPress={navigation.goBack} />
        ) : (
          <>
            <Button
              title="Ulangi Latihan"
              icon="refresh"
              onPress={() => navigation.replace(ROUTES.LATIHAN_SOAL, { assignmentId: assignment.id })}
              style={styles.gap}
            />
            <Button
              title={materialId ? 'Kembali ke Materi' : 'Kembali ke Tugas'}
              variant="secondary"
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
  gap: { marginBottom: spacing.sm + 2 },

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

  sectionHint: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted, marginTop: -spacing.xs, marginBottom: spacing.sm },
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