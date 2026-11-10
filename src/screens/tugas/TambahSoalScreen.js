// Tambah Soal — guru menyusun soal pilihan ganda untuk latihan: tambah, ubah, hapus, pratinjau.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// route.params: { assignmentId }
// Kunci jawaban dipilih dengan mengetuk huruf di depan pilihan. Saat mengubah soal,
// form muncul langsung di posisi soal tersebut (tidak perlu menggulir ke bawah).
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppTextInput, Button, Card, EmptyState, InfoBox, LoadingView, Screen } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { createQuestion, deleteQuestion, getAssignment, getQuestionsWithAnswers, updateQuestion } from '../../services/tugas';
import { colors, fonts, fontSize, radius, spacing } from '../../theme';
import { AssignmentHeaderCard, InfoPills, formatScore } from './TugasParts';

const KEYS = ['A', 'B', 'C', 'D'];
const EMPTY_FORM = { questionText: '', options: { A: '', B: '', C: '', D: '' }, correct: null, explanation: '', points: '1' };

function toForm(question) {
  const options = { ...EMPTY_FORM.options };
  for (const option of question.options) options[option.key] = option.text;
  return {
    questionText: question.question_text,
    options,
    correct: question.correct_option,
    explanation: question.explanation ?? '',
    points: String(Number(question.points)),
  };
}

async function fetchSoal(assignmentId) {
  const [assignment, questions] = await Promise.all([getAssignment(assignmentId), getQuestionsWithAnswers(assignmentId)]);
  return { assignment, questions };
}

function IconButton({ icon, label, onPress, danger }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.iconButton, danger && styles.iconDanger, pressed && styles.dimmed]}
    >
      <Ionicons name={icon} size={16} color={danger ? colors.danger : colors.primaryDark} />
    </Pressable>
  );
}

function QuestionCard({ question, number, onEdit, onDelete }) {
  return (
    <Card>
      <View style={styles.cardHead}>
        <View style={styles.numberBadge}>
          <Text style={styles.numberText}>Soal {number}</Text>
        </View>
        <Text style={styles.points}>{formatScore(question.points)} poin</Text>
        <View style={styles.cardActions}>
          <IconButton icon="create-outline" label={`Ubah soal ${number}`} onPress={onEdit} />
          <IconButton icon="trash-outline" label={`Hapus soal ${number}`} danger onPress={onDelete} />
        </View>
      </View>
      <Text style={styles.cardText}>{question.question_text}</Text>
      {question.options.map((option) => {
        const correct = option.key === question.correct_option;
        return (
          <View key={option.key} style={[styles.optionLine, correct && styles.optionLineCorrect]}>
            <Text style={[styles.optionKey, correct && styles.optionKeyCorrect]}>{option.key}</Text>
            <Text style={styles.optionLineText} numberOfLines={2}>
              {option.text}
            </Text>
            {correct ? <Ionicons name="checkmark-circle" size={16} color={colors.success} /> : null}
          </View>
        );
      })}
    </Card>
  );
}

// Form tambah / ubah soal. Semua isian dikendalikan dari layar induk.
function QuestionForm({ title, form, setForm, errors, saving, editing, onSave, onCancel }) {
  const setOption = (key, text) => setForm((current) => ({ ...current, options: { ...current.options, [key]: text } }));
  return (
    <Card style={[styles.form, editing && styles.formEditing]}>
      <View style={styles.formHead}>
        <View style={styles.formIcon}>
          <Ionicons name={editing ? 'create' : 'add'} size={16} color={colors.white} />
        </View>
        <Text style={styles.formTitle}>{title}</Text>
      </View>

      <AppTextInput
        label="Pertanyaan"
        placeholder="Tulis pertanyaan"
        value={form.questionText}
        onChangeText={(text) => setForm((current) => ({ ...current, questionText: text }))}
        multiline
        textAlignVertical="top"
        error={errors.questionText}
      />

      <Text style={styles.label}>Pilihan jawaban</Text>
      <Text style={styles.hint}>Ketuk huruf untuk menandai kunci jawaban.</Text>
      {KEYS.map((key) => {
        const correct = form.correct === key;
        return (
          <View key={key} style={styles.optionRow}>
            <Pressable
              onPress={() => setForm((current) => ({ ...current, correct: key }))}
              accessibilityRole="radio"
              accessibilityState={{ selected: correct }}
              accessibilityLabel={`Jadikan ${key} kunci jawaban`}
              style={[styles.keyButton, correct && styles.keyButtonCorrect]}
            >
              {correct ? (
                <Ionicons name="checkmark" size={18} color={colors.white} />
              ) : (
                <Text style={styles.keyButtonText}>{key}</Text>
              )}
            </Pressable>
            <AppTextInput
              placeholder={`Pilihan ${key}${key > 'B' ? ' (opsional)' : ''}`}
              value={form.options[key]}
              onChangeText={(text) => setOption(key, text)}
              style={styles.optionInput}
            />
          </View>
        );
      })}
      {errors.options ? <InfoBox tone="rose" message={errors.options} style={styles.gapSmall} /> : null}
      {errors.correct ? <InfoBox tone="rose" message={errors.correct} style={styles.gapSmall} /> : null}

      <AppTextInput
        label="Pembahasan (opsional)"
        icon="bulb-outline"
        placeholder="Tampil di Hasil Latihan setelah siswa mengumpulkan"
        value={form.explanation}
        onChangeText={(text) => setForm((current) => ({ ...current, explanation: text }))}
        multiline
        textAlignVertical="top"
        style={styles.topGap}
      />
      <AppTextInput
        label="Poin"
        icon="star-outline"
        value={form.points}
        onChangeText={(text) => setForm((current) => ({ ...current, points: text }))}
        keyboardType="decimal-pad"
        error={errors.points}
      />

      {errors.form ? <InfoBox tone="rose" message={errors.form} style={styles.gapSmall} /> : null}
      <Button
        title={editing ? 'Simpan Perubahan Soal' : 'Simpan Soal'}
        icon={editing ? 'checkmark' : 'add'}
        onPress={onSave}
        loading={saving}
      />
      {editing ? <Button title="Batal ubah" variant="outline" onPress={onCancel} style={styles.topGapSmall} /> : null}
    </Card>
  );
}

export default function TambahSoalScreen({ navigation, route }) {
  const { assignmentId } = route.params ?? {};
  const [data, setData] = useState(null); // { assignment, questions }
  const [error, setError] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Dipakai ulang setelah simpan / hapus soal.
  const load = useCallback(async () => {
    try {
      setData(await fetchSoal(assignmentId));
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, [assignmentId]);

  // Muat pertama kali. setState hanya di dalam .then supaya tidak memicu render berantai.
  useEffect(() => {
    let active = true;
    fetchSoal(assignmentId)
      .then((result) => active && setData(result))
      .catch((e) => {
        if (!active) return;
        setError(e.message);
        setData((current) => current ?? { assignment: null, questions: [] });
      });
    return () => {
      active = false;
    };
  }, [assignmentId]);

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setErrors({});
  }

  function startEdit(question) {
    setEditingId(question.id);
    setForm(toForm(question));
    setErrors({});
  }

  async function handleSave() {
    const filledKeys = KEYS.filter((key) => form.options[key].trim());
    const next = {};
    if (!form.questionText.trim()) next.questionText = 'Isi pertanyaan.';
    if (filledKeys.length < 2) next.options = 'Isi minimal 2 pilihan jawaban.';
    else if (!form.correct || !filledKeys.includes(form.correct)) next.correct = 'Ketuk huruf pilihan yang terisi untuk menandai kunci jawaban.';
    const points = Number(form.points.replace(',', '.'));
    if (!points || points <= 0) next.points = 'Poin harus lebih dari 0.';
    setErrors(next);
    if (Object.keys(next).length) return;

    const options = filledKeys.map((key) => ({ key, text: form.options[key].trim() }));
    setSaving(true);
    try {
      if (editingId) {
        await updateQuestion(editingId, {
          question_text: form.questionText.trim(),
          options,
          correct_option: form.correct,
          explanation: form.explanation.trim() || null,
          points,
        });
      } else {
        await createQuestion({
          assignmentId,
          questionText: form.questionText.trim(),
          options,
          correctOption: form.correct,
          explanation: form.explanation.trim(),
          points,
          sortOrder: (data?.questions.length ?? 0) + 1,
        });
      }
      resetForm();
      await load();
    } catch (e) {
      setErrors({ form: e.message });
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(question, number) {
    Alert.alert('Hapus soal?', `Soal ${number} akan dihapus. Nilai siswa yang sudah mengumpulkan tidak dihitung ulang.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteQuestion(question.id);
            if (editingId === question.id) resetForm();
            await load();
          } catch (e) {
            setError(e.message);
          }
        },
      },
    ]);
  }

  if (!data) return <LoadingView />;

  const { assignment, questions } = data;
  const totalPoints = questions.reduce((sum, item) => sum + Number(item.points), 0);
  const formProps = { form, setForm, errors, saving, onSave: handleSave, onCancel: resetForm };

  return (
    <Screen edges={['bottom']}>
      {assignment ? (
        <>
          <AssignmentHeaderCard assignment={assignment} />
          <InfoPills
            items={[
              { label: `${questions.length} soal · ${formatScore(totalPoints)} poin`, tone: 'lavender', icon: 'list-outline' },
              { label: `Nilai maks. ${formatScore(assignment.max_score)}`, tone: 'mint', icon: 'star-outline' },
            ]}
          />
        </>
      ) : null}
      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      {questions.length === 0 ? (
        <EmptyState title="Belum ada soal" message="Tambahkan soal pertama lewat form di bawah." />
      ) : (
        questions.map((question, index) =>
          editingId === question.id ? (
            <QuestionForm key={question.id} title={`Ubah Soal ${index + 1}`} editing {...formProps} />
          ) : (
            <QuestionCard
              key={question.id}
              question={question}
              number={index + 1}
              onEdit={() => startEdit(question)}
              onDelete={() => confirmDelete(question, index + 1)}
            />
          )
        )
      )}

      {!editingId ? <QuestionForm title={`Soal ${questions.length + 1}`} {...formProps} /> : null}

      <View style={styles.bottomActions}>
        <Button
          title="Pratinjau"
          icon="eye-outline"
          variant="secondary"
          disabled={!questions.length}
          onPress={() => navigation.navigate(ROUTES.LATIHAN_SOAL, { assignmentId })}
          style={styles.flex}
        />
        <Button title="Selesai" icon="checkmark" onPress={navigation.goBack} style={styles.flex} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { marginBottom: spacing.md },
  gapSmall: { marginBottom: spacing.sm + 2 },
  topGap: { marginTop: spacing.sm },
  topGapSmall: { marginTop: spacing.sm + 2 },
  dimmed: { opacity: 0.5 },

  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  numberBadge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.peach,
  },
  numberText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, color: '#B5541C' },
  points: { flex: 1, fontFamily: fonts.bold, fontSize: fontSize.caption, color: colors.textMuted },
  cardActions: { flexDirection: 'row', gap: spacing.xs + 2 },
  iconButton: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconDanger: { backgroundColor: colors.rose },
  cardText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    color: colors.text,
    lineHeight: 21,
    marginTop: spacing.sm + 2,
    marginBottom: spacing.sm,
  },
  optionLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.md,
    marginTop: spacing.xs,
    backgroundColor: colors.surface,
  },
  optionLineCorrect: { backgroundColor: colors.mint },
  optionKey: { width: 16, fontFamily: fonts.black, fontSize: fontSize.caption + 1, color: colors.textMuted },
  optionKeyCorrect: { color: colors.successDark },
  optionLineText: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.caption + 1, color: colors.text },

  form: { borderWidth: 1.5, borderColor: colors.lavenderBorder },
  formEditing: { borderColor: colors.primary },
  formHead: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  formIcon: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  formTitle: { fontFamily: fonts.black, fontSize: fontSize.subtitle, color: colors.text },
  label: { fontFamily: fonts.bold, fontSize: fontSize.body, color: colors.text },
  hint: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2, marginBottom: spacing.sm },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  keyButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: colors.lavenderBorder,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyButtonCorrect: { backgroundColor: colors.success, borderColor: colors.success },
  keyButtonText: { fontFamily: fonts.black, fontSize: fontSize.body, color: colors.primaryDark },
  optionInput: { flex: 1, marginBottom: 0 },

  bottomActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
});