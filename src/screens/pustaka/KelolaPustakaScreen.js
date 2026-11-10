// Kelola Pustaka (tab admin) — daftar topik: urutkan, terbitkan/draf, ubah, hapus, dan buat topik baru.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Button, EmptyState, InfoBox, LoadingView, Screen, StatTile, TopicCover } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { deleteTopic, getManagedTopics, saveTopicOrder, updateTopic } from '../../services/pustaka';
import { colors, fonts, fontSize, radius, shadow, spacing } from '../../theme';
import { ContentCounts, IconButton, confirmAction, notify } from './PustakaParts';

function StatusPill({ published, onPress, disabled }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={published ? 'Jadikan draf' : 'Terbitkan topik'}
      style={({ pressed }) => [styles.status, published ? styles.statusOn : styles.statusOff, pressed && styles.dimmed]}
    >
      <Ionicons name={published ? 'checkmark-circle' : 'eye-off'} size={13} color={published ? colors.successDark : colors.creamText} />
      <Text style={[styles.statusText, { color: published ? colors.successDark : colors.creamText }]}>
        {published ? 'Terbit' : 'Draf · terbitkan'}
      </Text>
    </Pressable>
  );
}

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
  const itemTotal = topics.reduce((sum, topic) => sum + topic.itemCount, 0);

  return (
    <Screen edges={[]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <Button title="Buat Topik Baru" icon="add" onPress={() => navigation.navigate(ROUTES.FORM_TOPIK)} style={styles.add} />
      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      {topics.length === 0 ? (
        <EmptyState
          title="Belum ada topik"
          message="Mulai dengan membuat topik, mis. Pengantar Sistem Operasi, lalu isi dengan video, audio, modul, dan soal."
        />
      ) : (
        <>
          <View style={styles.stats}>
            <StatTile icon="checkmark-circle" value={published} label="Terbit" tone="mint" />
            <StatTile icon="eye-off" value={topics.length - published} label="Draf" tone="cream" />
            <StatTile icon="albums" value={itemTotal} label="Materi" tone="lavender" />
          </View>
          <Text style={styles.hint}>Urutan di bawah sama dengan urutan yang dilihat pengguna.</Text>

          {topics.map((topic, index) => (
            <Pressable
              key={topic.id}
              onPress={() => navigation.navigate(ROUTES.KELOLA_TOPIK, { topicId: topic.id })}
              accessibilityRole="button"
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            >
              <View style={styles.clip}>
                <View>
                  <TopicCover title={topic.title} subject={topic.subject} height={86} />
                  <View style={styles.numberPill}>
                    <Text style={styles.numberText}>{String(index + 1).padStart(2, '0')}</Text>
                  </View>
                  <View style={styles.statusWrap}>
                    <StatusPill published={topic.is_published} disabled={busy} onPress={() => togglePublish(topic)} />
                  </View>
                </View>

                <View style={styles.body}>
                  <Text style={styles.eyebrow}>{topic.subject.toUpperCase()}</Text>
                  <Text style={styles.title} numberOfLines={2}>
                    {topic.title}
                  </Text>
                  <ContentCounts typeCounts={topic.typeCounts} questionCount={topic.questionCount} style={styles.counts} />
                  <View style={styles.bottom}>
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
  gap: { marginBottom: spacing.md },
  add: { marginBottom: spacing.lg },
  pressed: { transform: [{ scale: 0.98 }] },
  dimmed: { opacity: 0.6 },
  stats: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  hint: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted, marginBottom: spacing.sm + 2 },

  card: { borderRadius: radius.xl, backgroundColor: colors.white, marginBottom: spacing.md, ...shadow.soft },
  clip: { borderRadius: radius.xl, overflow: 'hidden' },
  numberPill: {
    position: 'absolute',
    top: spacing.sm + 2,
    left: spacing.sm + 2,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  numberText: { fontFamily: fonts.black, fontSize: fontSize.caption, color: colors.text },
  statusWrap: { position: 'absolute', top: spacing.sm + 2, right: spacing.sm + 2 },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  statusOn: { backgroundColor: colors.mint },
  statusOff: { backgroundColor: colors.cream },
  statusText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1 },

  body: { padding: spacing.md },
  eyebrow: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, color: colors.primary, letterSpacing: 0.3 },
  title: { fontFamily: fonts.black, fontSize: fontSize.subtitle + 1, color: colors.text, marginTop: 2 },
  counts: { marginTop: spacing.sm },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingTop: spacing.sm + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  meta: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.caption - 1, color: colors.textMuted, paddingRight: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.xs + 2 },
});