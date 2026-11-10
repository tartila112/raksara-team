// Kelola Topik (admin) — isi satu topik: materi video/audio/modul, latihan soal, dan status terbit.
// Pemilik: PJ-2.
// route.params: { topicId }
import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Badge, Button, EmptyState, InfoBox, LoadingView, Screen } from '../../components';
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
import { colors, fontSize, radius, spacing } from '../../theme';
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
        <Text style={pustakaStyles.error}>{error}</Text>
        <Button title="Coba lagi" variant="outline" onPress={load} />
      </Screen>
    );
  }

  const { topic, items, questionCount } = data;

  return (
    <Screen edges={['bottom']} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={pustakaStyles.eyebrow}>{topic.subject.toUpperCase()}</Text>
          <Badge label={topic.is_published ? 'Terbit' : 'Draf'} tone={topic.is_published ? 'mint' : 'cream'} />
        </View>
        <Text style={styles.title}>{topic.title}</Text>
        {topic.description ? (
          <Text style={styles.description} numberOfLines={3}>
            {topic.description}
          </Text>
        ) : null}
        <View style={styles.headerActions}>
          <Button
            title="Ubah Info Topik"
            variant="secondary"
            onPress={() => navigation.navigate(ROUTES.FORM_TOPIK, { topicId })}
            style={styles.half}
          />
          <Button
            title={topic.is_published ? 'Jadikan Draf' : 'Terbitkan'}
            variant={topic.is_published ? 'outline' : 'primary'}
            onPress={togglePublish}
            disabled={busy}
            style={styles.half}
          />
        </View>
      </View>

      {error ? <Text style={pustakaStyles.error}>{error}</Text> : null}

      <Text style={pustakaStyles.sectionTitle}>Materi ({items.length})</Text>
      <Button
        title="+ Tambah Video / Audio / Modul"
        onPress={() => navigation.navigate(ROUTES.FORM_MATERI_PUSTAKA, { topicId })}
        style={pustakaStyles.gap}
      />
      {items.length === 0 ? (
        <EmptyState title="Belum ada materi" message="Tambahkan materi pertama untuk topik ini." />
      ) : (
        items.map((item, index) => (
          <Pressable
            key={item.id}
            onPress={() => navigation.navigate(ROUTES.MATERI_PUSTAKA, { itemId: item.id })}
            accessibilityRole="button"
            style={({ pressed }) => [styles.card, pressed && pustakaStyles.pressed]}
          >
            <View style={styles.cardTop}>
              <TypeIcon type={item.type} size={36} />
              <View style={styles.cardText}>
                <Text style={pustakaStyles.eyebrow}>
                  MATERI {index + 1} · {LIBRARY_TYPE_LABELS[item.type].toUpperCase()}
                </Text>
                <Text style={styles.cardTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {isExternalUrl(item.file_url) ? item.file_url : fileNameFromPath(item.file_url)}
                </Text>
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
          </Pressable>
        ))
      )}

      <Text style={[pustakaStyles.sectionTitle, styles.section]}>Latihan soal</Text>
      <View style={styles.quiz}>
        <Text style={styles.quizTitle}>{questionCount ? `${questionCount} soal pilihan ganda` : 'Belum ada soal'}</Text>
        <Text style={styles.meta}>Nilai dihitung otomatis (0–100). Pengguna bisa mengulang latihan dan melihat pembahasan.</Text>
        <Button
          title={questionCount ? 'Kelola Soal' : '+ Buat Soal Latihan'}
          onPress={() => navigation.navigate(ROUTES.KELOLA_SOAL_PUSTAKA, { topicId })}
          style={styles.quizButton}
        />
      </View>

      {!topic.is_published ? (
        <InfoBox
          tone="cream"
          title="Topik masih draf"
          message="Siswa dan guru belum bisa melihat topik ini. Tekan Terbitkan setelah materi dan soal siap."
          style={styles.section}
        />
      ) : null}

      <Button
        title="Lihat sebagai Pengguna"
        variant="outline"
        onPress={() => navigation.navigate(ROUTES.DETAIL_TOPIK, { topicId })}
        style={styles.section}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: colors.primarySoft, borderRadius: radius.lg, padding: spacing.md + 2, marginBottom: spacing.lg },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: fontSize.title, fontWeight: '700', color: colors.text, marginTop: spacing.xs },
  description: { fontSize: fontSize.caption + 1, color: colors.textMuted, lineHeight: 19, marginTop: spacing.xs },
  headerActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  half: { flex: 1, paddingHorizontal: spacing.sm },

  card: {
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm + 2,
    backgroundColor: colors.background,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  cardText: { flex: 1 },
  cardTitle: { fontSize: fontSize.body + 1, fontWeight: '700', color: colors.text, marginTop: 2 },
  meta: { fontSize: fontSize.caption - 1, color: colors.textMuted, marginTop: 2 },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.xs,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  section: { marginTop: spacing.lg },
  quiz: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md },
  quizTitle: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.text },
  quizButton: { marginTop: spacing.md },
});
