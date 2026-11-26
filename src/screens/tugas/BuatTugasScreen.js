// Buat / Ubah Tugas — guru membuat tugas berkas atau latihan pilihan ganda.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// route.params: { classId } untuk tugas baru, atau { assignmentId } untuk mengubah.
// Latihan baru langsung lanjut ke Tambah Soal.
// Tenggat dipilih lewat pemilih tanggal & jam bawaan HP (tidak perlu mengetik format tanggal).
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  AppTextInput,
  Button,
  Card,
  ChoiceChips,
  ClassPicker,
  DateTimeField,
  FilePickerField,
  InfoBox,
  LoadingView,
  Screen,
  SelectInput,
} from '../../components';
import { ROUTES } from '../../navigation/routes';
import { getTeachingClasses } from '../../services/kelas';
import { getMaterials } from '../../services/materi';
import { createAssignment, fileNameFromPath, getAssignment, updateAssignment, uploadAttachment } from '../../services/tugas';
import { colors, fonts, fontSize, gradients, radius, spacing } from '../../theme';
import { playFeedback } from '../../lib/feedback';
import { notify } from '../../lib/dialog';

const NO_MATERIAL = 'Tidak dikaitkan ke materi';

const TYPE_OPTIONS = [
  { value: 'tugas', icon: 'document-text', title: 'Tugas', text: 'Siswa unggah berkas' },
  { value: 'latihan', icon: 'list', title: 'Latihan', text: 'Pilihan ganda, dinilai otomatis' },
];

const QUICK_DEADLINES = [
  { value: 1, label: 'Besok' },
  { value: 3, label: '3 hari' },
  { value: 7, label: '1 minggu' },
];

// Hari ini + n hari, pukul 23.59.
function daysFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(23, 59, 0, 0);
  return date;
}

// Ganti tanggal saja (jam tetap) / jam saja (tanggal tetap).
function withDate(base, picked) {
  const next = new Date(base);
  next.setFullYear(picked.getFullYear(), picked.getMonth(), picked.getDate());
  return next;
}
function withTime(base, picked) {
  const next = new Date(base);
  next.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
  return next;
}

function SectionTitle({ icon, children }) {
  return (
    <View style={styles.sectionRow}>
      <View style={styles.sectionIcon}>
        <Ionicons name={icon} size={14} color={colors.primary} />
      </View>
      <Text style={styles.sectionTitle}>{children}</Text>
    </View>
  );
}

function TypeCard({ option, selected, onPress }) {
  const content = (
    <>
      <View style={[styles.typeIcon, selected && styles.typeIconSelected]}>
        <Ionicons name={option.icon} size={20} color={selected ? colors.primary : colors.textMuted} />
      </View>
      <Text style={[styles.typeTitle, selected && styles.typeTitleSelected]}>{option.title}</Text>
      <Text style={[styles.typeText, selected && styles.typeTextSelected]}>{option.text}</Text>
      {selected ? (
        <View style={styles.typeCheck}>
          <Ionicons name="checkmark" size={12} color={colors.primary} />
        </View>
      ) : null}
    </>
  );
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.typeWrap, pressed && styles.pressed]}
    >
      {selected ? (
        <LinearGradient colors={gradients.violet} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.type}>
          {content}
        </LinearGradient>
      ) : (
        <View style={[styles.type, styles.typeIdle]}>{content}</View>
      )}
    </Pressable>
  );
}

export default function BuatTugasScreen({ navigation, route }) {
  const { classId: initialClassId, assignmentId } = route.params ?? {};
  const isEdit = Boolean(assignmentId);

  const [classes, setClasses] = useState(null);
  const [original, setOriginal] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [classId, setClassId] = useState(initialClassId ?? null);
  const [type, setType] = useState('tugas');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [materialId, setMaterialId] = useState(null);
  const [hasDeadline, setHasDeadline] = useState(true);
  const [deadline, setDeadline] = useState(() => daysFromNow(7));
  const [maxScore, setMaxScore] = useState('100');
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? 'Ubah Tugas' : 'Buat Tugas' });
    (async () => {
      try {
        const [teaching, assignment] = await Promise.all([
          getTeachingClasses(),
          isEdit ? getAssignment(assignmentId) : Promise.resolve(null),
        ]);
        setClasses(teaching);
        if (assignment) {
          setOriginal(assignment);
          setClassId(assignment.class_id);
          setType(assignment.type);
          setTitle(assignment.title);
          setDescription(assignment.description ?? '');
          setMaterialId(assignment.material_id);
          setHasDeadline(Boolean(assignment.deadline));
          if (assignment.deadline) setDeadline(new Date(assignment.deadline));
          setMaxScore(String(Number(assignment.max_score)));
        } else if (!initialClassId) {
          setClassId(teaching[0]?.id ?? null);
        }
      } catch (e) {
        setErrors({ form: e.message });
        setClasses((current) => current ?? []);
      }
    })();
  }, [navigation, isEdit, assignmentId, initialClassId]);

  // Daftar materi kelas untuk pilihan "Materi terkait".
  useEffect(() => {
    if (!classId) return;
    getMaterials(classId)
      .then(setMaterials)
      .catch(() => setMaterials([]));
  }, [classId]);

  function validate() {
    const next = {};
    if (!classId) next.classId = 'Pilih kelas.';
    if (!title.trim()) next.title = 'Isi judul tugas.';
    const score = Number(maxScore.replace(',', '.'));
    if (!score || score <= 0 || score > 999) next.maxScore = 'Nilai maksimal antara 1 dan 999.';
    if (hasDeadline && !isEdit && deadline <= new Date()) next.deadline = 'Tenggat harus setelah waktu sekarang.';
    return next;
  }

  async function handleSave() {
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      const deadlineIso = hasDeadline ? deadline.toISOString() : null;
      const attachmentUrl = file ? await uploadAttachment(classId, file) : original?.attachment_url ?? null;
      const fields = {
        title: title.trim(),
        description: description.trim(),
        materialId,
        deadline: deadlineIso,
        maxScore: Number(maxScore.replace(',', '.')),
        attachmentUrl,
      };

      if (isEdit) {
        await updateAssignment(assignmentId, {
          title: fields.title,
          description: fields.description || null,
          material_id: materialId || null,
          deadline: deadlineIso,
          max_score: fields.maxScore,
          attachment_url: attachmentUrl,
        });
        playFeedback('simpan');
        notify('Tersimpan', 'Perubahan tugas sudah disimpan.');
        navigation.goBack();
        return;
      }

      const created = await createAssignment({ classId, type, ...fields });
      playFeedback('simpan');
      if (type === 'latihan') {
        navigation.replace(ROUTES.TAMBAH_SOAL, { assignmentId: created.id });
      } else {
        notify('Tugas dibuat', 'Siswa di kelas ini sudah bisa melihat dan mengumpulkan tugas.');
        navigation.goBack();
      }
    } catch (e) {
      setErrors({ form: e.message });
    } finally {
      setSaving(false);
    }
  }

  if (!classes) return <LoadingView />;

  const kelas = classes.find((item) => item.id === classId);
  const material = materials.find((item) => item.id === materialId);

  return (
    <Screen
      edges={['bottom']}
      footer={
        <Button
          title={isEdit ? 'Simpan Perubahan' : type === 'latihan' ? 'Simpan & Tambah Soal' : 'Buat Tugas'}
          icon={type === 'latihan' && !isEdit ? 'arrow-forward' : 'checkmark'}
          onPress={handleSave}
          loading={saving}
        />
      }
    >
      {kelas ? (
        <ClassPicker
          classes={isEdit ? [kelas] : classes}
          classId={classId}
          onChange={(id) => {
            setClassId(id);
            setMaterialId(null);
          }}
        />
      ) : (
        <InfoBox tone="rose" message={errors.classId ?? 'Kamu belum punya kelas.'} style={styles.gap} />
      )}

      {!isEdit ? (
        <View style={styles.types}>
          {TYPE_OPTIONS.map((option) => (
            <TypeCard
              key={option.value}
              option={option}
              selected={type === option.value}
              onPress={() => {
                setType(option.value);
                setHasDeadline(option.value === 'tugas');
              }}
            />
          ))}
        </View>
      ) : null}

      <Card>
        <SectionTitle icon="create">Isi {type === 'latihan' ? 'latihan' : 'tugas'}</SectionTitle>
        <AppTextInput
          label="Judul"
          icon="text-outline"
          placeholder="Contoh: Perhitungan FCFS"
          value={title}
          onChangeText={setTitle}
          error={errors.title}
        />
        <AppTextInput
          label="Instruksi untuk siswa"
          placeholder="Jelaskan apa yang harus dikerjakan dan format jawabannya"
          value={description}
          onChangeText={setDescription}
          multiline
          textAlignVertical="top"
        />
        <SelectInput
          label="Materi terkait"
          placeholder={NO_MATERIAL}
          value={material?.title ?? NO_MATERIAL}
          options={[NO_MATERIAL, ...materials.map((item) => item.title)]}
          onChange={(label) => setMaterialId(materials.find((item) => item.title === label)?.id ?? null)}
          hint={
            type === 'latihan'
              ? 'Latihan yang dikaitkan muncul sebagai tombol "Lanjut ke Latihan Soal" di materi tersebut.'
              : 'Opsional. Membantu siswa melihat materi yang perlu dipelajari.'
          }
        />
        <AppTextInput
          label="Nilai maksimal"
          icon="star-outline"
          value={maxScore}
          onChangeText={setMaxScore}
          keyboardType="decimal-pad"
          error={errors.maxScore}
          hint={type === 'latihan' ? 'Skor latihan dihitung otomatis dan diskalakan ke nilai ini.' : undefined}
          style={styles.last}
        />
      </Card>

      <Card>
        <SectionTitle icon="calendar">Tenggat</SectionTitle>
        <ChoiceChips
          options={[
            { value: true, label: 'Atur tenggat' },
            { value: false, label: 'Tanpa tenggat' },
          ]}
          value={hasDeadline}
          onChange={setHasDeadline}
        />
        {hasDeadline ? (
          <>
            <Text style={styles.quickLabel}>Cepat pilih</Text>
            <ChoiceChips
              options={QUICK_DEADLINES}
              value={null}
              onChange={(days) => {
                setDeadline(daysFromNow(days));
                setErrors((current) => ({ ...current, deadline: undefined }));
              }}
            />
            <DateTimeField
              label="Tanggal"
              mode="date"
              value={deadline}
              minimumDate={isEdit ? undefined : new Date()}
              onChange={(picked) => {
                setDeadline((current) => withDate(current, picked));
                setErrors((current) => ({ ...current, deadline: undefined }));
              }}
            />
            <DateTimeField
              label="Jam"
              mode="time"
              value={deadline}
              onChange={(picked) => {
                setDeadline((current) => withTime(current, picked));
                setErrors((current) => ({ ...current, deadline: undefined }));
              }}
              error={errors.deadline}
              hint="Pengumpulan setelah jam ini ditandai terlambat."
              style={styles.last}
            />
          </>
        ) : (
          <Text style={styles.noDeadline}>Siswa bisa mengumpulkan kapan saja tanpa ditandai terlambat.</Text>
        )}
      </Card>

      <Card>
        <SectionTitle icon="attach">Lampiran (opsional)</SectionTitle>
        <FilePickerField
          title="Pilih lampiran"
          hint="Mis. soal dalam PDF atau data yang dibutuhkan siswa"
          file={file}
          onChange={setFile}
        />
        {original?.attachment_url && !file ? (
          <View style={styles.current}>
            <Ionicons name="document-attach-outline" size={14} color={colors.textMuted} />
            <Text style={styles.currentText}>
              Lampiran saat ini: {fileNameFromPath(original.attachment_url)} (biarkan jika tidak diganti)
            </Text>
          </View>
        ) : null}
      </Card>

      {errors.form ? <InfoBox tone="rose" message={errors.form} style={styles.gap} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },
  last: { marginBottom: 0 },
  pressed: { transform: [{ scale: 0.98 }] },

  types: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  typeWrap: { flex: 1 },
  type: { flex: 1, borderRadius: radius.lg, padding: spacing.md, minHeight: 118 },
  typeIdle: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.lavenderBorder },
  typeIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  typeIconSelected: { backgroundColor: colors.white },
  typeTitle: { fontFamily: fonts.black, fontSize: fontSize.body + 1, color: colors.text },
  typeTitleSelected: { color: colors.white },
  typeText: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2, lineHeight: 17 },
  typeTextSelected: { color: 'rgba(255,255,255,0.9)' },
  typeCheck: {
    position: 'absolute',
    top: spacing.sm + 2,
    right: spacing.sm + 2,
    width: 22,
    height: 22,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },

  sectionRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  sectionIcon: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  sectionTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.body + 1, color: colors.text },

  quickLabel: { fontFamily: fonts.bold, fontSize: fontSize.caption, color: colors.textMuted, marginBottom: spacing.xs },
  noDeadline: { fontFamily: fonts.regular, fontSize: fontSize.caption + 1, color: colors.textMuted, lineHeight: 19 },
  current: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.sm },
  currentText: { flex: 1, fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted },
});