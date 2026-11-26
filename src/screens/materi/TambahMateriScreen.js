// Tambah / Ubah Materi — guru mengisi judul, penjelasan, jenis, dan berkas/tautan materi.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// route.params: { classId } untuk materi baru, atau { materialId } untuk mengubah.
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  AppTextInput,
  Button,
  Card,
  ChoiceChips,
  ClassPicker,
  FilePickerField,
  InfoBox,
  LoadingView,
  Screen,
  SelectInput,
} from '../../components';
import { classLabel } from '../../hooks/useTeachingClass';
import { getTeachingClasses } from '../../services/kelas';
import {
  MATERIAL_TYPES,
  MATERIAL_TYPE_LABELS,
  createMaterial,
  getMaterial,
  getNextSortOrder,
  isExternalUrl,
  removeMaterialFile,
  updateMaterial,
  uploadMaterialFile,
} from '../../services/materi';
import { fileNameFromPath } from '../../services/tugas';
import { colors, fonts, fontSize, radius, spacing } from '../../theme';
import { playFeedback } from '../../lib/feedback';
import { notify } from '../../lib/dialog';

const FILE_TYPES = {
  gambar: ['image/*'],
  video: ['video/*'],
  modul: [
    'application/pdf',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
};

const FILE_HINTS = {
  gambar: 'JPG atau PNG · maks. 50 MB',
  video: 'MP4 · maks. 50 MB. Video panjang sebaiknya lewat tautan YouTube',
  modul: 'PDF, PPT, atau Word · maks. 50 MB',
};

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

export default function TambahMateriScreen({ navigation, route }) {
  const { classId: initialClassId, materialId } = route.params ?? {};
  const isEdit = Boolean(materialId);

  const [classes, setClasses] = useState(null);
  const [original, setOriginal] = useState(null);
  const [classId, setClassId] = useState(initialClassId ?? null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('modul');
  const [videoSource, setVideoSource] = useState('link'); // 'link' | 'file'
  const [link, setLink] = useState('');
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? 'Ubah Materi' : 'Tambah Materi' });
    (async () => {
      try {
        const [teaching, material] = await Promise.all([
          getTeachingClasses(),
          isEdit ? getMaterial(materialId) : Promise.resolve(null),
        ]);
        setClasses(teaching);
        if (material) {
          setOriginal(material);
          setClassId(material.class_id);
          setTitle(material.title);
          setDescription(material.description ?? '');
          setType(material.type);
          if (material.type === 'video') {
            setVideoSource(isExternalUrl(material.file_url) ? 'link' : 'file');
            if (isExternalUrl(material.file_url)) setLink(material.file_url);
          }
        } else if (!initialClassId) {
          setClassId(teaching[0]?.id ?? null);
        }
      } catch (e) {
        setErrors({ form: e.message });
        setClasses((current) => current ?? []);
      }
    })();
  }, [navigation, isEdit, materialId, initialClassId]);

  const usesLink = type === 'video' && videoSource === 'link';
  // Saat mengubah: berkas lama dipakai jika jenis & sumbernya sama dan tidak memilih berkas baru.
  const keepsOldFile =
    isEdit && original && original.type === type && !usesLink && !isExternalUrl(original.file_url) && !file;

  function validate() {
    const next = {};
    if (!classId) next.classId = 'Pilih kelas.';
    if (!title.trim()) next.title = 'Isi judul materi.';
    if (usesLink && !isExternalUrl(link.trim())) next.link = 'Tempel tautan lengkap, diawali https://';
    if (!usesLink && !file && !keepsOldFile) next.file = 'Pilih berkas materi.';
    return next;
  }

  async function handleSave() {
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      let fileUrl = original?.file_url ?? null;
      if (usesLink) fileUrl = link.trim();
      else if (file) fileUrl = await uploadMaterialFile(classId, file);

      if (isEdit) {
        await updateMaterial(materialId, { title: title.trim(), description: description.trim() || null, type, file_url: fileUrl });
        if (original.file_url !== fileUrl) await removeMaterialFile(original.file_url).catch(() => {});
      } else {
        await createMaterial({
          classId,
          title: title.trim(),
          description: description.trim(),
          type,
          fileUrl,
          sortOrder: await getNextSortOrder(classId),
        });
      }
      playFeedback('simpan');
      notify('Tersimpan', isEdit ? 'Perubahan materi sudah disimpan.' : 'Materi baru sudah bisa dilihat siswa.');
      navigation.goBack();
    } catch (e) {
      setErrors({ form: e.message });
    } finally {
      setSaving(false);
    }
  }

  if (!classes) return <LoadingView />;

  const kelas = classes.find((item) => item.id === classId);

  return (
    <Screen
      edges={['bottom']}
      footer={
        <Button
          title={isEdit ? 'Simpan Perubahan' : 'Simpan Materi'}
          icon="checkmark"
          onPress={handleSave}
          loading={saving}
        />
      }
    >
      {isEdit ? (
        kelas ? (
          <ClassPicker classes={[kelas]} classId={kelas.id} onChange={() => {}} />
        ) : null
      ) : (
        <SelectInput
          label="Kelas"
          placeholder="Pilih kelas"
          value={kelas ? classLabel(kelas) : ''}
          options={classes.map(classLabel)}
          onChange={(label) => setClassId(classes.find((item) => classLabel(item) === label)?.id ?? null)}
          error={errors.classId}
        />
      )}

      <Card>
        <SectionTitle icon="create">Isi materi</SectionTitle>
        <AppTextInput
          label="Judul materi"
          icon="text-outline"
          placeholder="Contoh: Manajemen Proses"
          value={title}
          onChangeText={setTitle}
          error={errors.title}
        />
        <AppTextInput
          label="Penjelasan (tab Teks)"
          placeholder="Ringkasan atau isi materi yang dibaca siswa"
          value={description}
          onChangeText={setDescription}
          multiline
          textAlignVertical="top"
          hint="Opsional. Untuk video, teks ini tampil sebagai Catatan materi."
        />
      </Card>

      <Card>
        <SectionTitle icon="attach">Berkas materi</SectionTitle>
        <ChoiceChips
          label="Jenis materi"
          options={MATERIAL_TYPES.map((value) => ({ value, label: MATERIAL_TYPE_LABELS[value] }))}
          value={type}
          onChange={(value) => {
            setType(value);
            setFile(null);
            setErrors({});
          }}
        />

        {type === 'video' ? (
          <ChoiceChips
            label="Sumber video"
            options={[
              { value: 'link', label: 'Tautan YouTube / URL' },
              { value: 'file', label: 'Unggah berkas' },
            ]}
            value={videoSource}
            onChange={(value) => {
              setVideoSource(value);
              setFile(null);
            }}
          />
        ) : null}

        {usesLink ? (
          <AppTextInput
            label="Tautan video"
            icon="link-outline"
            placeholder="https://www.youtube.com/watch?v=..."
            value={link}
            onChangeText={setLink}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            error={errors.link}
          />
        ) : (
          <>
            <FilePickerField
              title={`Pilih berkas ${MATERIAL_TYPE_LABELS[type].toLowerCase()}`}
              hint={FILE_HINTS[type]}
              type={FILE_TYPES[type]}
              file={file}
              onChange={setFile}
              error={errors.file}
              style={styles.picker}
            />
            {keepsOldFile ? (
              <View style={styles.current}>
                <Ionicons name="document-attach-outline" size={14} color={colors.textMuted} />
                <Text style={styles.currentText}>
                  Berkas saat ini: {fileNameFromPath(original.file_url)} (biarkan jika tidak diganti)
                </Text>
              </View>
            ) : null}
          </>
        )}
      </Card>

      {!isEdit ? (
        <InfoBox
          title="Urutan bab"
          message="Materi baru ditaruh di urutan terakhir. Urutan bisa diubah dari Kelola Materi."
          style={styles.gap}
        />
      ) : null}

      {errors.form ? <InfoBox tone="rose" message={errors.form} style={styles.gap} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },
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
  picker: { marginBottom: spacing.sm },
  current: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  currentText: { flex: 1, fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted },
});