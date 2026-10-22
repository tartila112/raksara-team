// Buat / Ubah Tugas — guru membuat tugas berkas atau latihan pilihan ganda.
// Pemilik: PJ-2.
// route.params: { classId } untuk tugas baru, atau { assignmentId } untuk mengubah.
// Latihan baru langsung lanjut ke Tambah Soal.
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { AppTextInput, Button, ChoiceChips, FilePickerField, LoadingView, Screen, SelectInput } from '../../components';
import { classLabel } from '../../hooks/useTeachingClass';
import { ROUTES } from '../../navigation/routes';
import { parseTimeInput } from '../../services/administrasi';
import { getTeachingClasses } from '../../services/kelas';
import { getMaterials } from '../../services/materi';
import { createAssignment, fileNameFromPath, getAssignment, updateAssignment, uploadAttachment } from '../../services/tugas';
import { colors, fontSize, spacing } from '../../theme';

const NO_MATERIAL = 'Tidak dikaitkan ke materi';
const pad = (number) => String(number).padStart(2, '0');

// Date → '21/10/2026'
const formatDateInput = (date) => `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
// Date → '23.59'
const formatTimeInput = (date) => `${pad(date.getHours())}.${pad(date.getMinutes())}`;

// '21/10/2026' atau '21-10-2026' + '23.59' → Date (zona waktu HP), atau null jika tidak valid.
function parseDeadline(dateText, timeText) {
  const match = dateText.trim().match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  const time = parseTimeInput(timeText);
  if (!match || !time) return null;
  const [day, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const [hours, minutes] = time.split(':').map(Number);
  const date = new Date(year, month - 1, day, hours, minutes);
  return date.getDate() === day && date.getMonth() === month - 1 ? date : null;
}

function daysFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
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
  const [dateText, setDateText] = useState(formatDateInput(daysFromNow(7)));
  const [timeText, setTimeText] = useState('23.59');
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
          if (assignment.deadline) {
            const deadline = new Date(assignment.deadline);
            setDateText(formatDateInput(deadline));
            setTimeText(formatTimeInput(deadline));
          }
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
    if (hasDeadline && !parseDeadline(dateText, timeText)) next.deadline = 'Format tenggat: tanggal 21/10/2026 dan jam 23.59.';
    return next;
  }

  async function handleSave() {
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      const deadline = hasDeadline ? parseDeadline(dateText, timeText).toISOString() : null;
      const attachmentUrl = file ? await uploadAttachment(classId, file) : original?.attachment_url ?? null;
      const fields = {
        title: title.trim(),
        description: description.trim(),
        materialId,
        deadline,
        maxScore: Number(maxScore.replace(',', '.')),
        attachmentUrl,
      };

      if (isEdit) {
        await updateAssignment(assignmentId, {
          title: fields.title,
          description: fields.description || null,
          material_id: materialId || null,
          deadline,
          max_score: fields.maxScore,
          attachment_url: attachmentUrl,
        });
        Alert.alert('Tersimpan', 'Perubahan tugas sudah disimpan.');
        navigation.goBack();
        return;
      }

      const created = await createAssignment({ classId, type, ...fields });
      if (type === 'latihan') {
        navigation.replace(ROUTES.TAMBAH_SOAL, { assignmentId: created.id });
      } else {
        Alert.alert('Tugas dibuat', 'Siswa di kelas ini sudah bisa melihat dan mengumpulkan tugas.');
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
    <Screen edges={['bottom']}>
      {isEdit ? (
        <Text style={styles.classInfo}>{kelas ? classLabel(kelas) : ''}</Text>
      ) : (
        <SelectInput
          label="Kelas"
          placeholder="Pilih kelas"
          value={kelas ? classLabel(kelas) : ''}
          options={classes.map(classLabel)}
          onChange={(label) => {
            setClassId(classes.find((item) => classLabel(item) === label)?.id ?? null);
            setMaterialId(null);
          }}
          error={errors.classId}
        />
      )}

      {!isEdit ? (
        <ChoiceChips
          label="Jenis"
          options={[
            { value: 'tugas', label: 'Tugas (unggah berkas)' },
            { value: 'latihan', label: 'Latihan (pilihan ganda)' },
          ]}
          value={type}
          onChange={(value) => {
            setType(value);
            setHasDeadline(value === 'tugas');
          }}
        />
      ) : null}

      <AppTextInput label="Judul" placeholder="Contoh: Perhitungan FCFS" value={title} onChangeText={setTitle} error={errors.title} />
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

      <ChoiceChips
        label="Tenggat"
        options={[
          { value: true, label: 'Atur tenggat' },
          { value: false, label: 'Tanpa tenggat' },
        ]}
        value={hasDeadline}
        onChange={setHasDeadline}
      />
      {hasDeadline ? (
        <>
          <ChoiceChips
            options={[
              { value: 1, label: 'Besok' },
              { value: 3, label: '3 hari' },
              { value: 7, label: '1 minggu' },
            ]}
            value={null}
            onChange={(days) => {
              setDateText(formatDateInput(daysFromNow(days)));
              setTimeText('23.59');
            }}
          />
          <View style={styles.row}>
            <AppTextInput
              label="Tanggal"
              placeholder="21/10/2026"
              value={dateText}
              onChangeText={setDateText}
              keyboardType="numbers-and-punctuation"
              style={styles.date}
            />
            <AppTextInput
              label="Jam"
              placeholder="23.59"
              value={timeText}
              onChangeText={setTimeText}
              keyboardType="numbers-and-punctuation"
              style={styles.time}
            />
          </View>
          {errors.deadline ? <Text style={styles.error}>{errors.deadline}</Text> : null}
        </>
      ) : null}

      <AppTextInput
        label="Nilai maksimal"
        value={maxScore}
        onChangeText={setMaxScore}
        keyboardType="decimal-pad"
        error={errors.maxScore}
        hint={type === 'latihan' ? 'Skor latihan dihitung otomatis dan diskalakan ke nilai ini.' : undefined}
      />

      <Text style={styles.label}>Lampiran (opsional)</Text>
      <FilePickerField
        title="Pilih lampiran"
        hint="Mis. soal dalam PDF atau data yang dibutuhkan siswa"
        file={file}
        onChange={setFile}
        style={styles.picker}
      />
      {original?.attachment_url && !file ? (
        <Text style={styles.current}>Lampiran saat ini: {fileNameFromPath(original.attachment_url)}</Text>
      ) : null}

      {errors.form ? <Text style={styles.error}>{errors.form}</Text> : null}
      <Button
        title={isEdit ? 'Simpan Perubahan' : type === 'latihan' ? 'Simpan & Tambah Soal →' : 'Buat Tugas'}
        onPress={handleSave}
        loading={saving}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  classInfo: { fontSize: fontSize.body, fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm },
  date: { flex: 3 },
  time: { flex: 2 },
  label: { fontSize: fontSize.body, color: colors.text, marginBottom: spacing.sm, fontWeight: '600' },
  picker: { marginBottom: spacing.sm },
  current: { fontSize: fontSize.caption, color: colors.textMuted, marginBottom: spacing.md },
  error: { color: colors.danger, fontSize: fontSize.caption, marginBottom: spacing.md },
});
