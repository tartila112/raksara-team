// Form Materi Pustaka (admin) — unggah atau ubah satu materi: video, audio, atau modul.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// route.params: { topicId } untuk materi baru, atau { itemId } untuk mengubah.
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { AppTextInput, Button, Card, ChoiceChips, FilePickerField, InfoBox, LoadingView, Screen } from '../../components';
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
import { colors, fonts, fontSize, gradients, radius, spacing } from '../../theme';
import { TYPE_ICONS, TYPE_TONES, notify } from './PustakaParts';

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

// Kartu pilihan jenis materi (Video / Audio / Modul).
function TypeTile({ type, selected, onPress }) {
  const tone = TYPE_TONES[type];
  const content = (
    <>
      <View style={[styles.tileIcon, { backgroundColor: selected ? colors.white : tone.backgroundColor }]}>
        <Ionicons name={TYPE_ICONS[type]} size={20} color={selected ? colors.primary : tone.color} />
      </View>
      <Text style={[styles.tileText, selected && styles.tileTextSelected]}>{LIBRARY_TYPE_LABELS[type]}</Text>
    </>
  );
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.tileWrap, pressed && styles.pressed]}
    >
      {selected ? (
        <LinearGradient colors={gradients.violet} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.tile}>
          {content}
        </LinearGradient>
      ) : (
        <View style={[styles.tile, styles.tileIdle]}>{content}</View>
      )}
    </Pressable>
  );
}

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

  const footer = (
    <View>
      <Button
        title={isEdit ? 'Simpan Perubahan' : 'Simpan Materi'}
        icon="checkmark"
        onPress={() => handleSave('save')}
        loading={saving === 'save'}
        disabled={Boolean(saving) || !topic}
      />
      {!isEdit ? (
        <Button
          title="Simpan & Tambah Lagi"
          icon="add"
          variant="secondary"
          onPress={() => handleSave('again')}
          loading={saving === 'again'}
          disabled={Boolean(saving) || !topic}
          style={styles.footerGap}
        />
      ) : null}
    </View>
  );

  return (
    <Screen edges={['bottom']} footer={footer}>
      {topic ? (
        <View style={styles.topicPill}>
          <Ionicons name="library" size={13} color={colors.primaryDark} />
          <Text style={styles.topicText} numberOfLines={1}>
            Topik: {topic.title}
          </Text>
        </View>
      ) : null}
      {savedCount ? (
        <InfoBox
          tone="mint"
          icon="checkmark-circle"
          title={`${savedCount} materi tersimpan`}
          message="Lanjutkan mengisi materi berikutnya."
          style={styles.gap}
        />
      ) : null}

      <Text style={styles.label}>Jenis materi</Text>
      <View style={styles.tiles}>
        {LIBRARY_TYPES.map((value) => (
          <TypeTile
            key={value}
            type={value}
            selected={type === value}
            onPress={() => {
              setType(value);
              setFile(null);
              setErrors({});
            }}
          />
        ))}
      </View>
      <Text style={styles.typeText}>{info.description}</Text>

      <Card>
        <AppTextInput
          label="Judul materi"
          icon="text-outline"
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
          style={styles.last}
        />
      </Card>

      <Card>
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
            icon="link-outline"
            placeholder={info.linkPlaceholder}
            value={link}
            onChangeText={setLink}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            error={errors.link}
            style={styles.last}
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
            />
            {keepsOldFile ? (
              <View style={styles.current}>
                <Ionicons name="document-attach-outline" size={14} color={colors.textMuted} />
                <Text style={styles.currentText}>Berkas saat ini: {fileNameFromPath(original.file_url)} (biarkan jika tidak diganti)</Text>
              </View>
            ) : null}
          </>
        )}
      </Card>

      {saving && file ? (
        <InfoBox tone="sky" icon="cloud-upload" message="Mengunggah berkas… jangan tutup layar ini." style={styles.gap} />
      ) : null}
      {errors.form ? <InfoBox tone="rose" message={errors.form} style={styles.gap} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },
  last: { marginBottom: 0 },
  pressed: { transform: [{ scale: 0.97 }] },
  footerGap: { marginTop: spacing.sm },

  topicPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    maxWidth: '100%',
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
    marginBottom: spacing.md,
  },
  topicText: { flexShrink: 1, fontFamily: fonts.extrabold, fontSize: fontSize.caption + 1, color: colors.primaryDark },

  label: { fontFamily: fonts.bold, fontSize: fontSize.body, color: colors.text, marginBottom: spacing.sm },
  tiles: { flexDirection: 'row', gap: spacing.sm },
  tileWrap: { flex: 1 },
  tile: { alignItems: 'center', borderRadius: radius.lg, paddingVertical: spacing.md },
  tileIdle: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.lavenderBorder },
  tileIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tileText: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text, marginTop: spacing.sm },
  tileTextSelected: { color: colors.white },
  typeText: {
    fontFamily: fonts.regular,
    fontSize: fontSize.caption + 1,
    color: colors.textMuted,
    lineHeight: 19,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },

  current: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.sm },
  currentText: { flex: 1, fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted },
});