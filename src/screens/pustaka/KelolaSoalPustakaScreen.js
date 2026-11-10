// Kelola Soal Pustaka (admin) — menyusun latihan soal pilihan ganda satu topik: tambah, ubah, hapus, pratinjau.
// Pemilik: PJ-2.
// route.params: { topicId }
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { AppTextInput, Button, ChoiceChips, EmptyState, LoadingView, Screen } from '../../components';
import { ROUTES } from '../../navigation/routes';
import {
  createLibraryQuestion,
  deleteLibraryQuestion,
  getLibraryQuestionsWithAnswers,
  getLibraryTopic,
  updateLibraryQuestion,
} from '../../services/pustaka';
import { colors, fontSize, radius, spacing } from '../../theme';
import { confirmAction, pustakaStyles } from './PustakaParts';

const KEYS = ['A', 'B', 'C', 'D', 'E'];
const EMPTY_FORM = { questionText: '', options: { A: '', B: '', C: '', D: '', E: '' }, correct: null, explanation: '' };

function toForm(question) {
  const options = { ...EMPTY_FORM.options };
  for (const option of question.options) options[option.key] = option.text;
  return { questionText: question.question_text, options, correct: question.correct_option, explanation: question.explanation ?? '' };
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

  const setOption = (key, text) => setForm((current) => ({ ...current, options: { ...current.options, [key]: text } }));
  const filledKeys = KEYS.filter((key) => form.options[key].trim());

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setErrors({});
  }

  async function handleSave() {
    const next = {};
    if (!form.questionText.trim()) next.questionText = 'Isi pertanyaan.';
    if (filledKeys.length < 2) next.options = 'Isi minimal 2 pilihan jawaban.';
    if (!form.correct || !filledKeys.includes(form.correct)) next.correct = 'Pilih kunci jawaban dari pilihan yang terisi.';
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

  return (
    <Screen edges={['bottom']}>
      {topic ? (
        <>
          <Text style={pustakaStyles.eyebrow}>LATIHAN SOAL · {topic.subject.toUpperCase()}</Text>
          <Text style={styles.title}>{topic.title}</Text>
          <Text style={styles.meta}>{questions.length} soal · setiap soal bernilai sama, skor akhir 0–100</Text>
        </>
      ) : null}
      {error ? <Text style={pustakaStyles.error}>{error}</Text> : null}

      {questions.length === 0 ? (
        <EmptyState title="Belum ada soal" message="Tambahkan soal pertama lewat form di bawah." />
      ) : (
        questions.map((question, index) => (
          <View key={question.id} style={[styles.card, editingId === question.id && styles.cardEditing]}>
            <View style={styles.cardHead}>
              <Text style={styles.cardNumber}>Soal {index + 1}</Text>
              <View style={styles.cardActions}>
                <Pressable
                  onPress={() => {
                    setEditingId(question.id);
                    setForm(toForm(question));
                    setErrors({});
                  }}
                  hitSlop={8}
                  accessibilityLabel={`Ubah soal ${index + 1}`}
                >
                  <Ionicons name="create-outline" size={18} color={colors.primaryDark} />
                </Pressable>
                <Pressable onPress={() => confirmDelete(question, index + 1)} hitSlop={8} accessibilityLabel={`Hapus soal ${index + 1}`}>
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                </Pressable>
              </View>
            </View>
            <Text style={styles.cardText} numberOfLines={3}>
              {question.question_text}
            </Text>
            <Text style={styles.cardMeta}>
              Kunci {question.correct_option} · {question.options.length} pilihan{question.explanation ? ' · ada pembahasan' : ''}
            </Text>
          </View>
        ))
      )}

      <View style={styles.form}>
        <Text style={styles.formTitle}>{editingId ? 'Ubah soal' : 'Tambah soal baru'}</Text>
        <AppTextInput
          label="Pertanyaan"
          placeholder="Contoh: Algoritma penjadwalan yang memberi jatah waktu (quantum) bergiliran adalah…"
          value={form.questionText}
          onChangeText={(text) => setForm((current) => ({ ...current, questionText: text }))}
          multiline
          textAlignVertical="top"
          error={errors.questionText}
        />
        {KEYS.map((key) => (
          <AppTextInput
            key={key}
            placeholder={`Pilihan ${key}${key > 'B' ? ' (opsional)' : ''}`}
            value={form.options[key]}
            onChangeText={(text) => setOption(key, text)}
            style={styles.option}
          />
        ))}
        {errors.options ? <Text style={pustakaStyles.error}>{errors.options}</Text> : null}

        <ChoiceChips
          label="Kunci jawaban"
          options={KEYS.map((key) => ({ value: key, label: key }))}
          value={form.correct}
          onChange={(value) => setForm((current) => ({ ...current, correct: value }))}
          error={errors.correct}
        />
        <AppTextInput
          label="Pembahasan"
          placeholder="Jelaskan mengapa jawaban tersebut benar"
          value={form.explanation}
          onChangeText={(text) => setForm((current) => ({ ...current, explanation: text }))}
          multiline
          textAlignVertical="top"
          hint="Opsional, tetapi sangat membantu pengguna belajar dari kesalahan."
        />

        {errors.form ? <Text style={pustakaStyles.error}>{errors.form}</Text> : null}
        <Button title={editingId ? 'Simpan Perubahan Soal' : '+ Simpan Soal'} onPress={handleSave} loading={saving} style={pustakaStyles.gap} />
        {editingId ? <Button title="Batal ubah" variant="outline" onPress={resetForm} /> : null}
      </View>

      <Button
        title="Pratinjau Latihan"
        variant="secondary"
        disabled={!questions.length}
        onPress={() => navigation.navigate(ROUTES.LATIHAN_PUSTAKA, { topicId })}
        style={pustakaStyles.gap}
      />
      <Button title="Selesai" variant="outline" onPress={navigation.goBack} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: fontSize.title, fontWeight: '700', color: colors.text, marginTop: spacing.xs },
  meta: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: spacing.xs, marginBottom: spacing.md },
  card: { borderWidth: 1, borderColor: colors.lavenderBorder, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.sm + 2 },
  cardEditing: { borderColor: colors.violet, backgroundColor: colors.primarySoft },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardNumber: { fontSize: fontSize.caption, fontWeight: '700', color: colors.violet },
  cardActions: { flexDirection: 'row', gap: spacing.md },
  cardText: { fontSize: fontSize.body, color: colors.text, marginTop: spacing.xs, lineHeight: 20 },
  cardMeta: { fontSize: fontSize.caption - 1, color: colors.textMuted, marginTop: spacing.xs },
  form: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, marginTop: spacing.md, marginBottom: spacing.lg },
  formTitle: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  option: { marginBottom: spacing.sm },
});
