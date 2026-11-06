// Kelola Pustaka (tab admin) — daftar topik: urutkan, terbitkan/draf, ubah, hapus, dan buat topik baru.
// Pemilik: PJ-2.
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Badge, Button, EmptyState, LoadingView, Screen } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { deleteTopic, getManagedTopics, saveTopicOrder, updateTopic } from '../../services/pustaka';
import { colors, fontSize, radius, spacing } from '../../theme';
import { ContentCounts, IconButton, confirmAction, notify, pustakaStyles } from './PustakaParts';

export default function KelolaPustakaScreen({ navigation }) {
  const [topics, setTopics] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setTopics(await getManagedTopics());
    } catch (e) {
      setError(e.message);
      setTopics((current) => current ?? []);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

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
    const list = [...topics];
    const target = index + direction;
    [list[index], list[target]] = [list[target], list[index]];
    setTopics(list);
    run(() => saveTopicOrder(list));
  }

  async function togglePublish(topic) {
    if (!topic.is_published && !topic.itemCount) {
      notify('Topik masih kosong', 'Tambahkan minimal satu materi sebelum menerbitkan topik ini.');
      return;
    }
    const ok = await confirmAction(
      topic.is_published
        ? {
            title: 'Jadikan draf?',
            message: `"${topic.title}" akan disembunyikan dari siswa dan guru. Progres mereka tetap tersimpan.`,
            confirmLabel: 'Jadikan draf',
          }
        : {
            title: 'Terbitkan topik?',
            message: `"${topic.title}" akan bisa dilihat dan dipelajari semua siswa dan guru.`,
            confirmLabel: 'Terbitkan',
            destructive: false,
          }
    );
    if (ok) run(() => updateTopic(topic.id, { is_published: !topic.is_published }));
  }

  async function confirmDelete(topic) {
    const ok = await confirmAction({
      title: 'Hapus topik?',
      message: `"${topic.title}" beserta ${topic.itemCount} materi, ${topic.questionCount} soal, berkas, dan progres pengguna akan dihapus permanen.`,
    });
    if (ok) run(() => deleteTopic(topic.id));
  }

  if (!topics) return <LoadingView />;

  const published = topics.filter((topic) => topic.is_published).length;

  return (
    <Screen edges={[]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <Button title="+ Buat Topik Baru" onPress={() => navigation.navigate(ROUTES.FORM_TOPIK)} style={styles.add} />
      {error ? <Text style={pustakaStyles.error}>{error}</Text> : null}

      {topics.length === 0 ? (
        <EmptyState
          title="Belum ada topik"
          message="Mulai dengan membuat topik, mis. Pengantar Sistem Operasi, lalu isi dengan video, audio, modul, dan soal."
        />
      ) : (
        <>
          <Text style={styles.hint}>
            {published}/{topics.length} topik terbit. Urutan di bawah = urutan yang dilihat pengguna.
          </Text>
          {topics.map((topic, index) => (
            <Pressable
              key={topic.id}
              onPress={() => navigation.navigate(ROUTES.KELOLA_TOPIK, { topicId: topic.id })}
              accessibilityRole="button"
              style={({ pressed }) => [styles.card, pressed && pustakaStyles.pressed]}
            >
              <View style={styles.cardTop}>
                <View style={styles.cardText}>
                  <Text style={pustakaStyles.eyebrow}>
                    TOPIK {index + 1} · {topic.subject.toUpperCase()}
                  </Text>
                  <Text style={styles.cardTitle} numberOfLines={2}>
                    {topic.title}
                  </Text>
                </View>
                <Pressable
                  onPress={() => togglePublish(topic)}
                  disabled={busy}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={topic.is_published ? 'Jadikan draf' : 'Terbitkan topik'}
                >
                  <Badge label={topic.is_published ? 'Terbit' : 'Draf · terbitkan'} tone={topic.is_published ? 'mint' : 'cream'} />
                </Pressable>
              </View>
              <ContentCounts typeCounts={topic.typeCounts} questionCount={topic.questionCount} style={styles.counts} />
              <View style={styles.cardBottom}>
                <Text style={styles.meta}>Ketuk untuk mengisi materi & soal</Text>
                <View style={styles.actions}>
                  <IconButton icon="arrow-up" label="Naikkan urutan" disabled={busy || index === 0} onPress={() => move(index, -1)} />
                  <IconButton
                    icon="arrow-down"
                    label="Turunkan urutan"
                    disabled={busy || index === topics.length - 1}
                    onPress={() => move(index, 1)}
                  />
                  <IconButton
                    icon="create-outline"
                    label="Ubah topik"
                    disabled={busy}
                    onPress={() => navigation.navigate(ROUTES.FORM_TOPIK, { topicId: topic.id })}
                  />
                  <IconButton icon="trash-outline" label="Hapus topik" danger disabled={busy} onPress={() => confirmDelete(topic)} />
                </View>
              </View>
            </Pressable>
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  add: { marginBottom: spacing.lg },
  hint: { fontSize: fontSize.caption, color: colors.textMuted, marginBottom: spacing.sm },
  card: {
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm + 2,
    backgroundColor: colors.background,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  cardText: { flex: 1 },
  cardTitle: { fontSize: fontSize.body + 2, fontWeight: '700', color: colors.text, marginTop: 2 },
  counts: { marginTop: spacing.sm },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  meta: { flex: 1, fontSize: fontSize.caption - 1, color: colors.textMuted, paddingRight: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.xs },
});
