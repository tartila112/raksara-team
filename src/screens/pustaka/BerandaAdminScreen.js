// Beranda Pengelola Materi (admin) — ringkasan isi pustaka, pemakaian, dan topik yang perlu dilengkapi.
// Pemilik: PJ-2.
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, Card, InfoBox, LoadingView } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { getLibraryStats, getManagedTopics } from '../../services/pustaka';
import { colors, fontSize, radius, spacing } from '../../theme';
import { formatPercent, pustakaStyles } from './PustakaParts';

const STEPS = [
  'Buat topik (mis. "Manajemen Proses"). Topik baru tersimpan sebagai draf.',
  'Tambahkan video, audio, atau modul ke topik tersebut.',
  'Susun latihan soal pilihan ganda beserta pembahasannya.',
  'Terbitkan topik supaya bisa dipelajari semua siswa dan guru.',
];

function StatBox({ label, value, icon, tone }) {
  return (
    <View style={[styles.stat, tone]}>
      <Ionicons name={icon} size={18} color={colors.primaryDark} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

// Apa yang masih kurang dari sebuah topik, atau null jika sudah lengkap & terbit.
function missingParts(topic) {
  const parts = [];
  if (!topic.itemCount) parts.push('belum ada materi');
  if (!topic.questionCount) parts.push('belum ada soal');
  if (!topic.is_published) parts.push('belum terbit');
  return parts.length ? parts : null;
}

export default function BerandaAdminScreen({ navigation }) {
  const { profile } = useAuth();
  const [data, setData] = useState(null); // { stats, topics }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [stats, topics] = await Promise.all([getLibraryStats(), getManagedTopics()]);
      setData({ stats, topics });
    } catch (e) {
      setError(e.message);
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

  if (!data && !error) return <LoadingView />;

  const firstName = profile?.full_name?.split(' ')[0] ?? 'Pengelola';
  const stats = data?.stats;
  const todo = (data?.topics ?? []).map((topic) => ({ topic, missing: missingParts(topic) })).filter((row) => row.missing);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
    >
      <View style={styles.hero}>
        <View style={styles.heroText}>
          <Text style={styles.greeting}>Halo, {firstName} 👋</Text>
          <Text style={styles.heroSub}>Kelola Pustaka Materi untuk semua pengguna Raksara.</Text>
        </View>
        <Pressable onPress={() => navigation.navigate(ROUTES.PROFIL)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Buka profil">
          <Ionicons name="person-circle-outline" size={40} color={colors.primaryDark} />
        </Pressable>
      </View>

      {error ? <Text style={pustakaStyles.error}>{error}</Text> : null}

      {stats ? (
        <>
          <View style={styles.stats}>
            <StatBox label="Topik terbit" value={`${stats.published}/${stats.topics}`} icon="library-outline" tone={styles.lavender} />
            <StatBox label="Pengguna belajar" value={stats.learners} icon="people-outline" tone={styles.mint} />
            <StatBox label="Rata-rata skor" value={formatPercent(stats.avg_score)} icon="trophy-outline" tone={styles.cream} />
          </View>
          <View style={styles.stats}>
            <StatBox label="Video" value={stats.videos} icon="play-circle-outline" tone={styles.neutral} />
            <StatBox label="Audio" value={stats.audios} icon="headset-outline" tone={styles.neutral} />
            <StatBox label="Modul" value={stats.modules} icon="document-text-outline" tone={styles.neutral} />
            <StatBox label="Soal" value={stats.questions} icon="create-outline" tone={styles.neutral} />
          </View>
        </>
      ) : null}

      <Button title="+ Buat Topik Baru" onPress={() => navigation.navigate(ROUTES.FORM_TOPIK)} style={pustakaStyles.gap} />
      <View style={styles.row}>
        <Button title="Kelola Pustaka" variant="outline" onPress={() => navigation.navigate(ROUTES.KELOLA_PUSTAKA)} style={styles.half} />
        <Button title="Pratinjau" variant="outline" onPress={() => navigation.navigate(ROUTES.PUSTAKA)} style={styles.half} />
      </View>

      <Text style={[pustakaStyles.sectionTitle, styles.section]}>Perlu dilengkapi</Text>
      {data && todo.length === 0 ? (
        <Text style={styles.meta}>{data.topics.length ? 'Semua topik sudah lengkap dan terbit. 🎉' : 'Belum ada topik.'}</Text>
      ) : (
        todo.slice(0, 5).map(({ topic, missing }) => (
          <Card key={topic.id} onPress={() => navigation.navigate(ROUTES.KELOLA_TOPIK, { topicId: topic.id })} style={styles.todo}>
            <View style={styles.todoHead}>
              <Text style={styles.todoTitle} numberOfLines={1}>
                {topic.title}
              </Text>
              <Badge label={topic.is_published ? 'Terbit' : 'Draf'} tone={topic.is_published ? 'mint' : 'cream'} />
            </View>
            <Text style={styles.meta}>{missing.join(' · ')}</Text>
          </Card>
        ))
      )}

      <InfoBox
        title="Cara mengisi pustaka"
        message={STEPS.map((step, index) => `${index + 1}. ${step}`).join('\n')}
        style={styles.section}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: spacing.lg, backgroundColor: colors.background },
  hero: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  heroText: { flex: 1, paddingRight: spacing.sm },
  greeting: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  heroSub: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs },

  stats: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  stat: { flex: 1, borderRadius: radius.md, padding: spacing.sm + 2, alignItems: 'flex-start' },
  statValue: { fontSize: fontSize.title, fontWeight: '700', color: colors.text, marginTop: spacing.xs },
  statLabel: { fontSize: fontSize.caption - 1, color: colors.textMuted, marginTop: 2 },
  lavender: { backgroundColor: colors.lavender },
  mint: { backgroundColor: colors.mint },
  cream: { backgroundColor: colors.cream },
  neutral: { backgroundColor: colors.surface },

  row: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  half: { flex: 1 },
  section: { marginTop: spacing.lg },
  meta: { fontSize: fontSize.caption, color: colors.textMuted },
  todo: { marginBottom: spacing.sm },
  todoHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, marginBottom: spacing.xs },
  todoTitle: { flex: 1, fontSize: fontSize.body + 1, fontWeight: '700', color: colors.text },
});
