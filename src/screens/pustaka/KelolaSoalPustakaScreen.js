// Kelola Soal Pustaka (admin) — menyusun latihan soal pilihan ganda satu topik: tambah, ubah, hapus, pratinjau.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// route.params: { topicId }
// Kunci jawaban dipilih dengan mengetuk huruf di depan pilihan. Saat mengubah soal,
// form muncul langsung di posisi soal tersebut.
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { AppTextInput, Button, Card, EmptyState, InfoBox, LoadingView, Screen } from '../../components';
import { ROUTES } from '../../navigation/routes';
import {
  createLibraryQuestion,
  deleteLibraryQuestion,
  getLibraryQuestionsWithAnswers,
  getLibraryTopic,
  updateLibraryQuestion,
} from '../../services/pustaka';
import { colors, fonts, fontSize, radius, spacing } from '../../theme';
import { IconButton, confirmAction, pustakaStyles } from './PustakaParts';

const KEYS = ['A', 'B', 'C', 'D', 'E'];
const EMPTY_FORM = { questionText: '', options: { A: '', B: '', C: '', D: '', E: '' }, correct: null, explanation: '' };

function toForm(question) {
  const options = { ...EMPTY_FORM.options };
  for (const option of question.options) options[option.key] = option.text;
  return { questionText: question.question_text, options, correct: question.correct_option, explanation: question.explanation ?? '' };
}

function QuestionCard({ question, number, onEdit, onDelete }) {
  return (
    <Card>
      <View style={styles.cardHead}>
        <View style={styles.numberBadge}>
          <Text style={styles.numberText}>Soal {number}</Text>
        </View>
        <Text style={styles.cardMeta}>{question.explanation ? 'Ada pembahasan' : 'Tanpa pembahasan'}</Text>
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
        placeholder="Contoh: Algoritma penjadwalan yang memberi jatah waktu (quantum) bergiliran adalah…"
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
              {correct ? <Ionicons name="checkmark" size={18} color={colors.white} /> : <Text style={styles.keyButtonText}>{key}</Text>}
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
        label="Pembahasan"
        icon="bulb-outline"
        placeholder="Jelaskan mengapa jawaban tersebut benar"
        value={form.explanation}
        onChangeText={(text) => setForm((current) => ({ ...current, explanation: text }))}
        multiline
        textAlignVertical="top"
        hint="Opsional, tetapi sangat membantu pengguna belajar dari kesalahan."
        style={styles.topGap}
      />

      {errors.form ? <InfoBox tone="rose" message={errors.form} style={styles.gapSmall} /> : null}
      <Button title={editing ? 'Simpan Perubahan Soal' : 'Simpan Soal'} icon={editing ? 'checkmark' : 'add'} onPress={onSave} loading={saving} />
      {editing ? <Button title="Batal ubah" variant="outline" onPress={onCancel} style={styles.topGapSmall} /> : null}
    </Card>
  );
}

export default function KelolaSoalPustakaScreen({ navigation, route }) {
  const { topicId } = route.params ?? {};
  const [topic, setTopic] = useState(null);
  const [questions, setQuestions] = useState(null);
  const [error, setError] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [row, list] = await Promise.all([getLibraryTopic(topicId), getLibraryQuestionsWithAnswers(topicId)]);
      setTopic(row);
      setQuestions(list);
    } catch (e) {
      setError(e.message);
      setQuestions((current) => current ?? []);
    }
  }, [topicId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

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
    setErrors(next);
    if (Object.keys(next).length) return;

    const options = filledKeys.map((key) => ({ key, text: form.options[key].trim() }));
    setSaving(true);
    try {
      if (editingId) {
        await updateLibraryQuestion(editingId, {
          question_text: form.questionText.trim(),
          options,
          correct_option: form.correct,
          explanation: form.explanation.trim() || null,
        });
      } else {
        await createLibraryQuestion({
          topicId,
          questionText: form.questionText.trim(),
          options,
          correctOption: form.correct,
          explanation: form.explanation.trim(),
          sortOrder: (questions?.length ?? 0) + 1,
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

  async function confirmDelete(question, number) {
    const ok = await confirmAction({
      title: 'Hapus soal?',
      message: `Soal ${number} akan dihapus. Skor pengguna yang sudah mengerjakan tidak dihitung ulang.`,
    });
    if (!ok) return;
    try {
      await deleteLibraryQuestion(question.id);
      if (editingId === question.id) resetForm();
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  if (!questions) return <LoadingView />;

  const formProps = { form, setForm, errors, saving, onSave: handleSave, onCancel: resetForm };

  return (
    <Screen edges={['bottom']}>
      {topic ? (
        <Card style={styles.header}>
          <View style={styles.headerIcon}>
            <Ionicons name="list" size={22} color="#B4541B" />
          </View>
          <View style={styles.headerText}>
            <Text style={pustakaStyles.eyebrow}>LATIHAN SOAL · {topic.subject.toUpperCase()}</Text>
            <Text style={styles.title} numberOfLines={2}>
              {topic.title}
            </Text>
            <Text style={styles.meta}>{questions.length} soal · tiap soal bernilai sama, skor akhir 0–100</Text>
          </View>
        </Card>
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
          onPress={() => navigation.navigate(ROUTES.LATIHAN_PUSTAKA, { topicId })}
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

  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderWidth: 1.5, borderColor: colors.peachBorder },
  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: colors.peach,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flex: 1 },
  title: { fontFamily: fonts.black, fontSize: fontSize.subtitle + 1, color: colors.text, marginTop: 2 },
  meta: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },

  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  numberBadge: { paddingHorizontal: spacing.sm + 2, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: colors.sky },
  numberText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, color: colors.skyText },
  cardMeta: { flex: 1, fontFamily: fonts.bold, fontSize: fontSize.caption - 1, color: colors.textMuted },
  cardActions: { flexDirection: 'row', gap: spacing.xs + 2 },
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