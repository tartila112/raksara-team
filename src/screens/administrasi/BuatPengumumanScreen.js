// Buat Pengumuman — Guru mengirim pengumuman ke salah satu kelasnya.
// Pemilik: PJ-1 (Annisa).
// Dibuka dari Beranda Guru / layar Pengumuman: navigation.navigate(ROUTES.BUAT_PENGUMUMAN, { classId? })
// Setelah terkirim, layar ini diganti dengan Pengumuman (tombol kembali tidak membuka form lagi).
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import {
  AppTextInput,
  Button,
  Card,
  EmptyState,
  InfoBox,
  LoadingView,
  Screen,
  ScreenHeader,
  SelectInput,
} from '../../components';
import { ROUTES } from '../../navigation/routes';
import { createAnnouncement } from '../../services/administrasi';
import { getTeachingClasses } from '../../services/kelas';
import { spacing } from '../../theme';
import { playFeedback } from '../../lib/feedback';

const TITLE_MAX = 100;
const CONTENT_MAX = 1000;

function classLabel(kelas) {
  return `${kelas.name} · ${kelas.subject}`;
}

export default function BuatPengumumanScreen({ navigation, route }) {
  const [classes, setClasses] = useState(null); // null = sedang dimuat
  const [classLabelValue, setClassLabelValue] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);

  useEffect(() => {
    getTeachingClasses()
      .then((data) => {
        setClasses(data);
        const initial = data.find((kelas) => kelas.id === route.params?.classId) ?? data[0];
        if (initial) setClassLabelValue(classLabel(initial));
      })
      .catch((e) => {
        setClasses([]);
        setErrors({ form: e.message });
      });
  }, [route.params?.classId]);

  async function handleSend() {
    const kelas = classes.find((item) => classLabel(item) === classLabelValue);
    const nextErrors = {};
    if (!kelas) nextErrors.class = 'Pilih kelas tujuan.';
    if (!title.trim()) nextErrors.title = 'Isi judul pengumuman.';
    if (!content.trim()) nextErrors.content = 'Isi pengumuman tidak boleh kosong.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSending(true);
    try {
      await createAnnouncement({ classId: kelas.id, title, content });
      playFeedback('simpan');
      navigation.replace(ROUTES.PENGUMUMAN, { notice: `Pengumuman terkirim ke ${kelas.name}.` });
    } catch (e) {
      setErrors({ form: e.message });
      setSending(false);
    }
  }

  if (classes === null) return <LoadingView />;

  if (!classes.length) {
    return (
      <Screen edges={['bottom']}>
        <EmptyState
          title={errors.form ? 'Gagal memuat kelas' : 'Belum ada kelas'}
          message={errors.form ?? 'Buat kelas dulu agar bisa mengirim pengumuman.'}
        />
        {!errors.form ? <Button title="Buat Kelas" onPress={() => navigation.navigate(ROUTES.BUAT_KELAS)} /> : null}
      </Screen>
    );
  }

  return (
    <Screen
      edges={['bottom']}
      footer={<Button title="Kirim Pengumuman" icon="paper-plane" onPress={handleSend} loading={sending} />}
    >
      <ScreenHeader subtitle="Pengumuman langsung terlihat oleh semua siswa di kelas tujuan." style={styles.intro} />

      <Card>
        <SelectInput
          label="Kelas tujuan"
          placeholder="Pilih kelas"
          value={classLabelValue}
          options={classes.map(classLabel)}
          onChange={setClassLabelValue}
          error={errors.class}
        />
        <AppTextInput
          label="Judul"
          icon="text-outline"
          placeholder="Contoh: Ulangan harian Bab 2"
          value={title}
          onChangeText={setTitle}
          maxLength={TITLE_MAX}
          error={errors.title}
        />
        <AppTextInput
          label="Isi pengumuman"
          placeholder="Tulis informasi untuk siswa…"
          value={content}
          onChangeText={setContent}
          maxLength={CONTENT_MAX}
          multiline
          numberOfLines={6}
          textAlignVertical="top"
          error={errors.content}
          hint={`${content.length}/${CONTENT_MAX} karakter`}
        />
      </Card>

      <InfoBox
        tone="cream"
        title="Tips"
        message="Tulis tanggal dan jam dengan jelas, mis. “Kamis, 23 Okt pukul 07.30”, agar siswa tidak salah paham."
        style={styles.gap}
      />

      {errors.form ? <InfoBox tone="rose" message={errors.form} style={styles.gap} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { marginBottom: spacing.md },
  gap: { marginBottom: spacing.md },
});