// Form Topik (admin) — buat atau ubah topik pustaka: subjek, judul, dan deskripsi.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// route.params: {} untuk topik baru, atau { topicId } untuk mengubah.
// Topik baru tersimpan sebagai draf, lalu langsung dibuka di Kelola Topik untuk diisi.
// Sampul di atas ikut berubah saat judul diketik (gambar dipilih dari kata kunci judul).
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppTextInput, Button, Card, ChoiceChips, InfoBox, LoadingView, Screen, TopicCover } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { DEFAULT_SUBJECT, createTopic, getLibrarySubjects, getLibraryTopic, updateTopic } from '../../services/pustaka';
import { colors, fonts, fontSize, radius, shadow, spacing } from '../../theme';

export default function FormTopikScreen({ navigation, route }) {
  const { topicId } = route.params ?? {};
  const isEdit = Boolean(topicId);
  const [subjects, setSubjects] = useState(null);
  const [subject, setSubject] = useState(DEFAULT_SUBJECT);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? 'Ubah Topik' : 'Topik Baru' });
    (async () => {
      try {
        const [list, topic] = await Promise.all([getLibrarySubjects(), isEdit ? getLibraryTopic(topicId) : Promise.resolve(null)]);
        setSubjects(list);
        if (topic) {
          setSubject(topic.subject);
          setTitle(topic.title);
          setDescription(topic.description ?? '');
        }
      } catch (e) {
        setErrors({ form: e.message });
        setSubjects((current) => current ?? [DEFAULT_SUBJECT]);
      }
    })();
  }, [navigation, isEdit, topicId]);

  async function handleSave() {
    const next = {};
    if (!subject.trim()) next.subject = 'Isi subjek, mis. Sistem Operasi.';
    if (!title.trim()) next.title = 'Isi judul topik.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      if (isEdit) {
        await updateTopic(topicId, { subject: subject.trim(), title: title.trim(), description: description.trim() || null });
        navigation.goBack();
      } else {
        const topic = await createTopic({ subject, title, description });
        navigation.replace(ROUTES.KELOLA_TOPIK, { topicId: topic.id });
      }
    } catch (e) {
      setErrors({ form: e.message });
      setSaving(false);
    }
  }

  if (!subjects) return <LoadingView />;

  return (
    <Screen
      edges={['bottom']}
      footer={
        <Button
          title={isEdit ? 'Simpan Perubahan' : 'Buat Topik & Isi Materi'}
          icon={isEdit ? 'checkmark' : 'arrow-forward'}
          onPress={handleSave}
          loading={saving}
        />
      }
    >
      <View style={styles.preview}>
        <View style={styles.clip}>
          <TopicCover title={title.trim() || 'Topik baru'} subject={subject} height={120} />
          <View style={styles.previewBody}>
            <Text style={styles.previewEyebrow}>{(subject.trim() || DEFAULT_SUBJECT).toUpperCase()}</Text>
            <Text style={styles.previewTitle} numberOfLines={2}>
              {title.trim() || 'Judul topik'}
            </Text>
          </View>
        </View>
      </View>
      <Text style={styles.previewHint}>Pratinjau sampul. Gambarnya otomatis menyesuaikan kata di judul.</Text>

      <Card>
        <AppTextInput
          label="Subjek"
          icon="library-outline"
          placeholder={DEFAULT_SUBJECT}
          value={subject}
          onChangeText={setSubject}
          error={errors.subject}
          hint="Pengelompokan besar materi. Pilih yang sudah ada atau ketik subjek baru."
        />
        {subjects.length > 1 || subjects[0] !== subject ? (
          <ChoiceChips options={subjects.map((value) => ({ value, label: value }))} value={subject} onChange={setSubject} />
        ) : null}

        <AppTextInput
          label="Judul topik"
          icon="text-outline"
          placeholder="Contoh: Manajemen Proses dan Thread"
          value={title}
          onChangeText={setTitle}
          error={errors.title}
        />
        <AppTextInput
          label="Deskripsi"
          placeholder="Apa yang akan dipelajari di topik ini?"
          value={description}
          onChangeText={setDescription}
          multiline
          textAlignVertical="top"
          hint="Opsional. Tampil di halaman topik sebagai pengantar."
          style={styles.last}
        />
      </Card>

      {!isEdit ? (
        <InfoBox
          icon="eye-off"
          title="Disimpan sebagai draf"
          message="Setelah topik dibuat, kamu langsung bisa menambahkan video, audio, modul, dan soal. Terbitkan saat semuanya siap."
          style={styles.gap}
        />
      ) : null}

      {errors.form ? <InfoBox tone="rose" message={errors.form} style={styles.gap} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },
  last: { marginBottom: 0 },
  preview: { borderRadius: radius.xl, backgroundColor: colors.white, ...shadow.soft },
  clip: { borderRadius: radius.xl, overflow: 'hidden' },
  previewBody: { padding: spacing.md },
  previewEyebrow: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, color: colors.primary, letterSpacing: 0.3 },
  previewTitle: { fontFamily: fonts.black, fontSize: fontSize.title, color: colors.text, marginTop: 2 },
  previewHint: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.caption,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
});