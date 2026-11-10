// Kelola Topik (admin) — isi satu topik: materi video/audio/modul, latihan soal, dan status terbit.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// route.params: { topicId }
import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, Card, EmptyState, InfoBox, LoadingView, Screen, TopicCover } from '../../components';
import { ROUTES } from '../../navigation/routes';
import {
  LIBRARY_TYPE_LABELS,
  deleteLibraryItem,
  getLibraryQuestions,
  getLibraryTopic,
  getTopicItems,
  isExternalUrl,
  saveItemOrder,
  updateTopic,
} from '../../services/pustaka';
import { fileNameFromPath } from '../../services/tugas';
import { colors, fonts, fontSize, radius, shadow, spacing } from '../../theme';
import { IconButton, TypeIcon, confirmAction, notify, pustakaStyles } from './PustakaParts';

export default function KelolaTopikScreen({ navigation, route }) {
  const { topicId } = route.params ?? {};
  const [data, setData] = useState(null); // { topic, items, questionCount }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [topic, items, questions] = await Promise.all([getLibraryTopic(topicId), getTopicItems(topicId), getLibraryQuestions(topicId)]);
      setData({ topic, items, questionCount: questions.length });
    } catch (e) {
      setError(e.message);
    }
  }, [topicId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  useEffect(() => {
    if (data?.topic) navigation.setOptions({ title: data.topic.title });
  }, [navigation, data?.topic]);

  async function handleRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function run(action) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e.message);
    } finally {
      await load();
      setBusy(false);
    }
  }

  function move(index, direction) {
    const list = [...data.items];
    const target = index + direction;
    [list[index], list[target]] = [list[target], list[index]];
    setData({ ...data, items: list });
    run(() => saveItemOrder(list));
  }

  async function confirmDelete(item) {
    const ok = await confirmAction({
      title: 'Hapus materi?',
      message: `"${item.title}" dan berkasnya akan dihapus permanen.`,
    });
    if (ok) run(() => deleteLibraryItem(item));
  }

  async function togglePublish() {
    const { topic, items } = data;
    if (!topic.is_published && !items.length) {
      notify('Topik masih kosong', 'Tambahkan minimal satu materi sebelum menerbitkan topik ini.');
      return;
    }
    const ok = await confirmAction(
      topic.is_published
        ? { title: 'Jadikan draf?', message: 'Topik akan disembunyikan dari siswa dan guru.', confirmLabel: 'Jadikan draf' }
        : { title: 'Terbitkan topik?', message: 'Topik akan bisa dipelajari semua siswa dan guru.', confirmLabel: 'Terbitkan', destructive: false }
    );
    if (ok) run(() => updateTopic(topic.id, { is_published: !topic.is_published }));
  }

  if (!data && !error) return <LoadingView />;

  if (!data) {
    return (
      <Screen edges={['bottom']}>
        <EmptyState title="Topik gagal dimuat" message={error} mood="sad" />
        <Button title="Coba lagi" variant="secondary" onPress={load} />
      </Screen>
    );
  }

  const { topic, items, questionCount } = data;

  return (
    <Screen edges={['bottom']} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <View style={styles.banner}>
        <View style={styles.clip}>
          <TopicCover title={topic.title} subject={topic.subject} height={130} />
          <View style={styles.subjectPill}>
            <Ionicons name="library" size={12} color={colors.primaryDark} />
            <Text style={styles.subjectText}>{topic.subject}</Text>
          </View>
          <Badge
            label={topic.is_published ? 'Terbit' : 'Draf'}
            tone={topic.is_published ? 'mint' : 'cream'}
            icon={topic.is_published ? 'checkmark-circle' : 'eye-off'}
            style={styles.status}
          />
        </View>
      </View>

      <Text style={pustakaStyles.title}>{topic.title}</Text>
      {topic.description ? (
        <Text style={styles.description} numberOfLines={3}>
          {topic.description}
        </Text>
      ) : null}
      <View style={styles.headerActions}>
        <Button
          title="Ubah Info"
          icon="create-outline"
          variant="secondary"
          onPress={() => navigation.navigate(ROUTES.FORM_TOPIK, { topicId })}
          style={styles.half}
        />
        <Button
          title={topic.is_published ? 'Jadikan Draf' : 'Terbitkan'}
          icon={topic.is_published ? 'eye-off-outline' : 'rocket-outline'}
          variant={topic.is_published ? 'outline' : 'primary'}
          onPress={togglePublish}
          disabled={busy}
          style={styles.half}
        />
      </View>

      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      <Text style={[pustakaStyles.sectionTitle, styles.section]}>Materi ({items.length})</Text>
      <Button
        title="Tambah Video / Audio / Modul"
        icon="add"
        onPress={() => navigation.navigate(ROUTES.FORM_MATERI_PUSTAKA, { topicId })}
        style={styles.gap}
      />
      {items.length === 0 ? (
        <EmptyState title="Belum ada materi" message="Tambahkan materi pertama untuk topik ini." />
      ) : (
        items.map((item, index) => (
          <Card key={item.id} onPress={() => navigation.navigate(ROUTES.MATERI_PUSTAKA, { itemId: item.id })} style={styles.item}>
            <View style={styles.itemTop}>
              <TypeIcon type={item.type} />
              <View style={styles.itemText}>
                <Text style={styles.itemEyebrow}>
                  Materi {index + 1} · {LIBRARY_TYPE_LABELS[item.type]}
                </Text>
                <Text style={styles.itemTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                <View style={styles.fileRow}>
                  <Ionicons name={isExternalUrl(item.file_url) ? 'link-outline' : 'attach-outline'} size={12} color={colors.textMuted} />
                  <Text style={styles.meta} numberOfLines={1}>
                    {isExternalUrl(item.file_url) ? item.file_url : fileNameFromPath(item.file_url)}
                  </Text>
                </View>
              </View>
            </View>
            <View style={styles.actions}>
              <IconButton icon="arrow-up" label="Naikkan urutan" disabled={busy || index === 0} onPress={() => move(index, -1)} />
              <IconButton icon="arrow-down" label="Turunkan urutan" disabled={busy || index === items.length - 1} onPress={() => move(index, 1)} />
              <IconButton
                icon="create-outline"
                label="Ubah materi"
                disabled={busy}
                onPress={() => navigation.navigate(ROUTES.FORM_MATERI_PUSTAKA, { itemId: item.id })}
              />
              <IconButton icon="trash-outline" label="Hapus materi" danger disabled={busy} onPress={() => confirmDelete(item)} />
            </View>
          </Card>
        ))
      )}

      <Text style={[pustakaStyles.sectionTitle, styles.section]}>Latihan soal</Text>
      <Card style={styles.quiz}>
        <View style={styles.quizHead}>
          <View style={styles.quizIcon}>
            <Ionicons name="list" size={20} color="#B4541B" />
          </View>
          <View style={styles.itemText}>
            <Text style={styles.quizTitle}>{questionCount ? `${questionCount} soal pilihan ganda` : 'Belum ada soal'}</Text>
            <Text style={styles.quizMeta}>Nilai dihitung otomatis (0–100). Pengguna bisa mengulang dan melihat pembahasan.</Text>
          </View>
        </View>
        <Button
          title={questionCount ? 'Kelola Soal' : 'Buat Soal Latihan'}
          icon={questionCount ? 'create-outline' : 'add'}
          onPress={() => navigation.navigate(ROUTES.KELOLA_SOAL_PUSTAKA, { topicId })}
          style={styles.quizButton}
        />
      </Card>

      {!topic.is_published ? (
        <InfoBox
          tone="cream"
          icon="eye-off"
          title="Topik masih draf"
          message="Siswa dan guru belum bisa melihat topik ini. Tekan Terbitkan setelah materi dan soal siap."
          style={styles.section}
        />
      ) : null}

      <Button
        title="Lihat sebagai Pengguna"
        icon="eye-outline"
        variant="outline"
        onPress={() => navigation.navigate(ROUTES.DETAIL_TOPIK, { topicId })}
        style={styles.section}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },
  section: { marginTop: spacing.lg },

  banner: { borderRadius: radius.xl, backgroundColor: colors.white, marginBottom: spacing.md, ...shadow.soft },
  clip: { borderRadius: radius.xl, overflow: 'hidden' },
  subjectPill: {
    position: 'absolute',
    top: spacing.sm + 4,
    left: spacing.sm + 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  subjectText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption, color: colors.primaryDark },
  status: { position: 'absolute', top: spacing.sm + 4, right: spacing.sm + 4 },
  description: { fontFamily: fonts.regular, fontSize: fontSize.body, color: colors.textMuted, lineHeight: 21, marginTop: spacing.xs },
  headerActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  half: { flex: 1, paddingHorizontal: spacing.sm },

  item: { marginBottom: spacing.sm + 2 },
  itemTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  itemText: { flex: 1 },
  itemEyebrow: { fontFamily: fonts.bold, fontSize: fontSize.caption - 1, color: colors.textMuted },
  itemTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.body + 1, color: colors.text, marginTop: 1 },
  fileRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  meta: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.caption - 1, color: colors.textMuted },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.xs + 2,
    marginTop: spacing.sm + 2,
    paddingTop: spacing.sm + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  quiz: { borderWidth: 1.5, borderColor: colors.peachBorder },
  quizHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  quizIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.peach,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quizTitle: { fontFamily: fonts.black, fontSize: fontSize.subtitle, color: colors.text },
  quizMeta: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2, lineHeight: 17 },
  quizButton: { marginTop: spacing.md },
});