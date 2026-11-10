// Beranda Pengelola Materi (admin) — ringkasan isi pustaka, pemakaian, dan topik yang perlu dilengkapi.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
import { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  Badge,
  Button,
  Card,
  EmptyNote,
  HomeHero,
  HeroChip,
  InfoBox,
  LoadingView,
  Screen,
  SectionHeader,
  StatTile,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { getLibraryStats, getManagedTopics } from '../../services/pustaka';
import { colors, fonts, fontSize, gradients, radius, spacing } from '../../theme';
import { TONES } from '../../theme/tones';
import { formatPercent } from './PustakaParts';

const STEPS = [
  { title: 'Buat topik', text: 'Mis. "Manajemen Proses". Topik baru tersimpan sebagai draf.' },
  { title: 'Isi materi', text: 'Tambahkan video, audio, atau modul ke topik tersebut.' },
  { title: 'Susun latihan', text: 'Buat soal pilihan ganda beserta pembahasannya.' },
  { title: 'Terbitkan', text: 'Topik yang terbit bisa dipelajari semua siswa dan guru.' },
];

const CONTENT_TYPES = [
  { key: 'videos', label: 'Video', icon: 'play-circle', tone: 'rose' },
  { key: 'audios', label: 'Audio', icon: 'headset', tone: 'sky' },
  { key: 'modules', label: 'Modul', icon: 'document-text', tone: 'cream' },
  { key: 'questions', label: 'Soal', icon: 'create', tone: 'mint' },
];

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
    try {
      const [stats, topics] = await Promise.all([getLibraryStats(), getManagedTopics()]);
      setData({ stats, topics });
      setError(null);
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
    <Screen edges={['top']} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <HomeHero name={firstName} subtitle="Kelola Pustaka Materi untuk semua pengguna RAKSARA." mood="happy">
        {stats ? <HeroChip label={`${stats.published}/${stats.topics} topik terbit`} /> : null}
        {todo.length ? <HeroChip label={`${todo.length} perlu dilengkapi`} /> : null}
      </HomeHero>

      {error ? <InfoBox tone="rose" message={error} style={styles.topGap} /> : null}

      {stats ? (
        <>
          <View style={[styles.statRow, styles.topGap]}>
            <StatTile icon="library" value={`${stats.published}/${stats.topics}`} label="Topik terbit" tone="lavender" />
            <StatTile icon="people" value={stats.learners} label="Pengguna belajar" tone="mint" />
            <StatTile icon="trophy" value={formatPercent(stats.avg_score)} label="Rata-rata skor" tone="cream" />
          </View>

          <Card style={styles.contentCard}>
            {CONTENT_TYPES.map((type) => {
              const tone = TONES[type.tone];
              return (
                <View key={type.key} style={styles.contentItem}>
                  <View style={[styles.contentIcon, { backgroundColor: tone.bg }]}>
                    <Ionicons name={type.icon} size={18} color={tone.ink} />
                  </View>
                  <Text style={styles.contentValue}>{stats[type.key]}</Text>
                  <Text style={styles.contentLabel}>{type.label}</Text>
                </View>
              );
            })}
          </Card>
        </>
      ) : null}

      <Button title="Buat Topik Baru" icon="add" onPress={() => navigation.navigate(ROUTES.FORM_TOPIK)} />
      <View style={styles.buttonRow}>
        <Button
          title="Kelola"
          variant="secondary"
          onPress={() => navigation.navigate(ROUTES.KELOLA_PUSTAKA)}
          style={styles.half}
        />
        <Button
          title="Pratinjau"
          variant="secondary"
          onPress={() => navigation.navigate(ROUTES.PUSTAKA)}
          style={styles.half}
        />
      </View>

      <SectionHeader title="Perlu dilengkapi" />
      {data && todo.length === 0 ? (
        <EmptyNote
          icon="checkmark-circle-outline"
          message={data.topics.length ? 'Semua topik sudah lengkap dan terbit.' : 'Belum ada topik. Mulai dari tombol Buat Topik Baru.'}
        />
      ) : (
        todo.slice(0, 5).map(({ topic, missing }) => (
          <Card key={topic.id} onPress={() => navigation.navigate(ROUTES.KELOLA_TOPIK, { topicId: topic.id })}>
            <View style={styles.todoHead}>
              <Text style={styles.todoTitle} numberOfLines={1}>
                {topic.title}
              </Text>
              <Badge label={topic.is_published ? 'Terbit' : 'Draf'} tone={topic.is_published ? 'mint' : 'cream'} />
            </View>
            <View style={styles.missingRow}>
              {missing.map((part) => (
                <View key={part} style={styles.missingChip}>
                  <Ionicons name="alert-circle" size={12} color={colors.danger} />
                  <Text style={styles.missingText}>{part}</Text>
                </View>
              ))}
            </View>
          </Card>
        ))
      )}

      <SectionHeader title="Cara mengisi pustaka" />
      <Card>
        {STEPS.map((step, index) => (
          <View key={step.title} style={[styles.step, index === STEPS.length - 1 && styles.stepLast]}>
            <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>{index + 1}</Text>
            </LinearGradient>
            <View style={styles.stepText}>
              <Text style={styles.stepTitle}>{step.title}</Text>
              <Text style={styles.stepBody}>{step.text}</Text>
            </View>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topGap: { marginTop: spacing.md },
  statRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },

  contentCard: { flexDirection: 'row', justifyContent: 'space-between' },
  contentItem: { flex: 1, alignItems: 'center' },
  contentIcon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  contentValue: { fontFamily: fonts.black, fontSize: fontSize.subtitle + 1, color: colors.text, marginTop: spacing.xs },
  contentLabel: { fontFamily: fonts.semibold, fontSize: fontSize.caption - 1, color: colors.textMuted },

  buttonRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  half: { flex: 1 },

  todoHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  todoTitle: { flex: 1, fontFamily: fonts.extrabold, fontSize: fontSize.body + 1, color: colors.text },
  missingRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.sm },
  missingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.rose,
  },
  missingText: { fontFamily: fonts.bold, fontSize: fontSize.caption - 1, color: '#C2306B' },

  step: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.md },
  stepLast: { marginBottom: 0 },
  stepNumber: { width: 30, height: 30, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  stepNumberText: { fontFamily: fonts.black, fontSize: fontSize.body, color: colors.white },
  stepText: { flex: 1, marginLeft: spacing.md },
  stepTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text },
  stepBody: { fontFamily: fonts.regular, fontSize: fontSize.caption + 1, color: colors.textMuted, marginTop: 2, lineHeight: 18 },
});