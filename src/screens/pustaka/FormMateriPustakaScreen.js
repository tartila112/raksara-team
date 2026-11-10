// Form Materi Pustaka (admin) — unggah atau ubah satu materi: video, audio, atau modul.
// Pemilik: PJ-2.
// route.params: { topicId } untuk materi baru, atau { itemId } untuk mengubah.
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppTextInput, Button, ChoiceChips, FilePickerField, InfoBox, LoadingView, Screen } from '../../components';
import {
  LIBRARY_TYPES,
  LIBRARY_TYPE_LABELS,
  createLibraryItem,
  getLibraryItem,
  getLibraryTopic,
  isExternalUrl,
  removeLibraryFiles,
  updateLibraryItem,
  uploadLibraryFile,
} from '../../services/pustaka';
import { fileNameFromPath } from '../../services/tugas';
import { colors, fontSize, radius, spacing } from '../../theme';
import { TypeIcon, notify, pustakaStyles } from './PustakaParts';

const FILE_TYPES = {
  video: ['video/*'],
  audio: ['audio/*'],
  modul: [
    'application/pdf',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
};

const TYPE_INFO = {
  video: {
    description: 'Video penjelasan atau demo. Bisa diunggah (MP4) atau memakai tautan YouTube.',
    fileHint: 'MP4 · maks. 50 MB. Video panjang sebaiknya lewat tautan YouTube.',
    linkLabel: 'Tautan YouTube / URL video',
    linkPlaceholder: 'https://www.youtube.com/watch?v=...',
  },
  audio: {
    description: 'Rekaman suara / podcast materi yang bisa didengarkan sambil beraktivitas.',
    fileHint: 'MP3, M4A, atau WAV · maks. 50 MB.',
    linkLabel: 'URL berkas audio',
    linkPlaceholder: 'https://contoh.com/rekaman.mp3',
  },
  modul: {
    description: 'Bahan bacaan: modul, ringkasan, atau slide.',
    fileHint: 'PDF, PPT, atau Word · maks. 50 MB.',
    linkLabel: 'Tautan modul (mis. Google Drive)',
    linkPlaceholder: 'https://drive.google.com/...',
  },
};

export default function FormMateriPustakaScreen({ navigation, route }) {
  const { topicId: initialTopicId, itemId } = route.params ?? {};
  const isEdit = Boolean(itemId);

  const [topic, setTopic] = useState(null);
  const [original, setOriginal] = useState(null);
  const [type, setType] = useState('video');
  const [source, setSource] = useState('file'); // 'file' | 'link'
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [link, setLink] = useState('');
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(null); // null | 'save' | 'again'
  const [savedCount, setSavedCount] = useState(0);

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? 'Ubah Materi' : 'Tambah Materi' });
    (async () => {
      try {
        const item = isEdit ? await getLibraryItem(itemId) : null;
        setTopic(await getLibraryTopic(item?.topic_id ?? initialTopicId));
        if (item) {
          setOriginal(item);
          setType(item.type);
          setTitle(item.title);
          setDescription(item.description ?? '');
          setSource(isExternalUrl(item.file_url) ? 'link' : 'file');
          if (isExternalUrl(item.file_url)) setLink(item.file_url);
        }
      } catch (e) {
        setErrors({ form: e.message });
      }
    })();
  }, [navigation, isEdit, itemId, initialTopicId]);

  const usesLink = source === 'link';
  // Saat mengubah: berkas lama dipakai jika jenis & sumbernya sama dan tidak memilih berkas baru.
  const keepsOldFile = isEdit && original && original.type === type && !usesLink && !isExternalUrl(original.file_url) && !file;
  const info = TYPE_INFO[type];

  function resetForNext() {
    setTitle('');
    setDescription('');
    setLink('');
    setFile(null);
    setErrors({});
  }

  function validate() {
    const next = {};
    if (!title.trim()) next.title = 'Isi judul materi.';
    if (usesLink && !isExternalUrl(link.trim())) next.link = 'Tempel tautan lengkap, diawali https://';
    if (!usesLink && !file && !keepsOldFile) next.file = 'Pilih berkas materi.';
    return next;
  }

  async function handleSave(mode) {
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(mode);
    try {
      let fileUrl = original?.file_url ?? null;
      if (usesLink) fileUrl = link.trim();
      else if (file) fileUrl = await uploadLibraryFile(topic.id, file);

      if (isEdit) {
        await updateLibraryItem(itemId, { title: title.trim(), description: description.trim() || null, type, file_url: fileUrl });
        if (original.file_url !== fileUrl) await removeLibraryFiles([original.file_url]).catch(() => {});
        navigation.goBack();
        return;
      }

      await createLibraryItem({ topicId: topic.id, title, description, type, fileUrl });
      if (mode === 'again') {
        setSavedCount((count) => count + 1);
        resetForNext();
      } else {
        notify('Tersimpan', topic.is_published ? 'Materi baru sudah bisa dipelajari pengguna.' : 'Materi tersimpan di topik draf.');
        navigation.goBack();
      }
    } catch (e) {
      setErrors({ form: e.message });
    } finally {
      setSaving(null);
    }
  }

  if (!topic && !errors.form) return <LoadingView />;

  return (
    <Screen edges={['bottom']}>
      {topic ? <Text style={styles.topic}>Topik: {topic.title}</Text> : null}
      {savedCount ? (
        <InfoBox tone="mint" title={`${savedCount} materi tersimpan`} message="Lanjutkan mengisi materi berikutnya." style={styles.saved} />
      ) : null}

      <ChoiceChips
        label="Jenis materi"
        options={LIBRARY_TYPES.map((value) => ({ value, label: LIBRARY_TYPE_LABELS[value] }))}
        value={type}
        onChange={(value) => {
          setType(value);
          setFile(null);
          setErrors({});
        }}
      />
      <View style={styles.typeInfo}>
        <TypeIcon type={type} size={36} />
        <Text style={styles.typeText}>{info.description}</Text>
      </View>

      <AppTextInput
        label="Judul materi"
        placeholder="Contoh: Algoritma Penjadwalan Round Robin"
        value={title}
        onChangeText={setTitle}
        error={errors.title}
      />
      <AppTextInput
        label="Catatan / ringkasan"
        placeholder="Poin penting yang perlu diingat pengguna"
        value={description}
        onChangeText={setDescription}
        multiline
        textAlignVertical="top"
        hint="Opsional. Tampil di bawah video/audio/modul sebagai Catatan materi."
      />

      <ChoiceChips
        label="Sumber"
        options={[
          { value: 'file', label: 'Unggah berkas' },
          { value: 'link', label: 'Pakai tautan' },
        ]}
        value={source}
        onChange={(value) => {
          setSource(value);
          setFile(null);
          setErrors({});
        }}
      />

      {usesLink ? (
        <AppTextInput
          label={info.linkLabel}
          placeholder={info.linkPlaceholder}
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
            title={`Pilih berkas ${LIBRARY_TYPE_LABELS[type].toLowerCase()}`}
            hint={info.fileHint}
            type={FILE_TYPES[type]}
            file={file}
            onChange={setFile}
            error={errors.file}
            style={styles.picker}
          />
          {keepsOldFile ? (
            <Text style={styles.current}>Berkas saat ini: {fileNameFromPath(original.file_url)} (biarkan jika tidak diganti)</Text>
          ) : null}
        </>
      )}

      {saving && file ? <Text style={styles.uploading}>Mengunggah berkas… jangan tutup layar ini.</Text> : null}
      {errors.form ? <Text style={[pustakaStyles.error, styles.center]}>{errors.form}</Text> : null}

      <Button
        title={isEdit ? 'Simpan Perubahan' : 'Simpan Materi'}
        onPress={() => handleSave('save')}
        loading={saving === 'save'}
        disabled={Boolean(saving) || !topic}
        style={pustakaStyles.gap}
      />
      {!isEdit ? (
        <Button
          title="Simpan & Tambah Lagi"
          variant="secondary"
          onPress={() => handleSave('again')}
          loading={saving === 'again'}
          disabled={Boolean(saving) || !topic}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topic: { fontSize: fontSize.body, fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.md },
  saved: { marginBottom: spacing.md },
  typeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  typeText: { flex: 1, fontSize: fontSize.caption + 1, color: colors.textMuted, lineHeight: 19 },
  picker: { marginBottom: spacing.sm },
  current: { fontSize: fontSize.caption, color: colors.textMuted, marginBottom: spacing.md },
  uploading: { fontSize: fontSize.caption, color: colors.primaryDark, textAlign: 'center', marginVertical: spacing.sm },
  center: { textAlign: 'center' },
});
