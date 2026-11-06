// Form Topik (admin) — buat atau ubah topik pustaka: subjek, judul, dan deskripsi.
// Pemilik: PJ-2.
// route.params: {} untuk topik baru, atau { topicId } untuk mengubah.
// Topik baru tersimpan sebagai draf, lalu langsung dibuka di Kelola Topik untuk diisi.
import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { AppTextInput, Button, ChoiceChips, InfoBox, LoadingView, Screen } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { DEFAULT_SUBJECT, createTopic, getLibrarySubjects, getLibraryTopic, updateTopic } from '../../services/pustaka';
import { spacing } from '../../theme';
import { pustakaStyles } from './PustakaParts';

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
    <Screen edges={['bottom']}>
      <AppTextInput
        label="Subjek"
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
      />

      {!isEdit ? (
        <InfoBox
          title="Disimpan sebagai draf"
          message="Setelah topik dibuat, kamu langsung bisa menambahkan video, audio, modul, dan soal. Terbitkan saat semuanya siap."
          style={styles.info}
        />
      ) : null}

      {errors.form ? <Text style={[pustakaStyles.error, styles.center]}>{errors.form}</Text> : null}
      <Button title={isEdit ? 'Simpan Perubahan' : 'Buat Topik & Isi Materi'} onPress={handleSave} loading={saving} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  info: { marginVertical: spacing.md },
  center: { textAlign: 'center' },
});
