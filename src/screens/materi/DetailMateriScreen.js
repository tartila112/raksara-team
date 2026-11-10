// Detail Materi — isi materi (teks + gambar/modul), posisi bab, dan lanjut ke latihan.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// route.params: { materialId } — dari Daftar Materi, Kelola Materi, atau Progres (Annisa).
import { useCallback, useState } from 'react';
import { Image, Linking, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, Card, EmptyState, InfoBox, LoadingView, Screen, StepHeader } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { MATERIAL_TYPE_LABELS, getMaterialDetail, getMaterialUrl, youtubeThumbnail } from '../../services/materi';
import { fileNameFromPath } from '../../services/tugas';
import { colors, fonts, fontSize, radius, shadow, spacing } from '../../theme';
import { toneFor } from '../../theme/tones';
import { MaterialActions, MateriTabs, TYPE_ICONS } from './MateriParts';

function MediaCard({ material, url, onOpen, onPlay }) {
  const tone = toneFor(material.class?.subject);

  if (material.type === 'gambar') {
    return (
      <Pressable
        onPress={onOpen}
        style={[styles.media, { backgroundColor: tone.bg }]}
        accessibilityRole="imagebutton"
        accessibilityLabel="Buka gambar materi"
      >
        {url ? (
          <Image source={{ uri: url }} style={styles.image} resizeMode="contain" />
        ) : (
          <Ionicons name={TYPE_ICONS.gambar} size={40} color={tone.ink} />
        )}
      </Pressable>
    );
  }

  if (material.type === 'video') {
    const thumbnail = youtubeThumbnail(material.file_url);
    return (
      <Pressable
        onPress={onPlay}
        style={[styles.media, { backgroundColor: tone.bg }]}
        accessibilityRole="button"
        accessibilityLabel="Putar video materi"
      >
        {thumbnail ? <Image source={{ uri: thumbnail }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
        <View style={styles.play}>
          <Ionicons name="play" size={26} color={colors.primary} />
        </View>
      </Pressable>
    );
  }

  return (
    <View style={[styles.media, styles.modul, { backgroundColor: tone.bg }]}>
      <View style={styles.modulIcon}>
        <Ionicons name="document-text" size={30} color={tone.ink} />
      </View>
      <Text style={styles.modulName} numberOfLines={2}>
        {fileNameFromPath(material.file_url) ?? 'Modul materi'}
      </Text>
      <Button title="Buka Modul" icon="open-outline" variant="secondary" onPress={onOpen} style={styles.modulButton} />
    </View>
  );
}

export default function DetailMateriScreen({ navigation, route }) {
  const { materialId } = route.params ?? {};
  const [detail, setDetail] = useState(null); // hasil getMaterialDetail + url
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!materialId) {
      setError('Materi tidak ditemukan.');
      return;
    }
    try {
      const result = await getMaterialDetail(materialId);
      const url = result.material.type === 'video' ? null : await getMaterialUrl(result.material).catch(() => null);
      setDetail({ ...result, url });
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, [materialId]);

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

  async function openFile() {
    try {
      const url = detail.url ?? (await getMaterialUrl(detail.material));
      if (url) await Linking.openURL(url);
    } catch (e) {
      setError(`Berkas tidak bisa dibuka: ${e.message}`);
    }
  }

  if (!detail && !error) return <LoadingView />;

  if (!detail) {
    return (
      <Screen>
        <StepHeader />
        <EmptyState title="Materi gagal dimuat" message={error} mood="sad" />
        <Button title="Coba lagi" variant="secondary" onPress={load} />
      </Screen>
    );
  }

  const { material, position, total } = detail;

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <StepHeader step={`Bab ${position}/${total}`} />

      <View style={styles.badges}>
        <Badge label={MATERIAL_TYPE_LABELS[material.type]} tone="lavender" />
        {material.class?.subject ? <Badge label={material.class.subject} tone="sky" /> : null}
      </View>
      <Text style={styles.title}>{material.title}</Text>
      {material.class?.name ? <Text style={styles.subtitle}>Kelas {material.class.name}</Text> : null}

      <MediaCard
        material={material}
        url={detail.url}
        onOpen={openFile}
        onPlay={() => navigation.replace(ROUTES.VIDEO_MATERI, { materialId: material.id })}
      />

      <MateriTabs detail={detail} active="teks" navigation={navigation} />

      <Card>
        <Text style={styles.body}>{material.description || 'Guru belum menambahkan penjelasan teks untuk materi ini.'}</Text>
      </Card>
      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      <View style={styles.spacer} />
      <MaterialActions detail={detail} navigation={navigation} onCompleted={load} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  title: { fontFamily: fonts.black, fontSize: fontSize.heading, color: colors.text, marginTop: spacing.sm },
  subtitle: { fontFamily: fonts.semibold, fontSize: fontSize.caption + 1, color: colors.textMuted, marginTop: 2 },
  media: {
    height: 200,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  image: { width: '100%', height: '100%' },
  play: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.strong,
  },
  modul: { padding: spacing.md },
  modulIcon: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modulName: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text, marginTop: spacing.sm, textAlign: 'center' },
  modulButton: { marginTop: spacing.md, paddingHorizontal: spacing.lg },
  body: { fontFamily: fonts.regular, fontSize: fontSize.body + 1, color: colors.text, lineHeight: 24 },
  spacer: { flex: 1, minHeight: spacing.md },
});