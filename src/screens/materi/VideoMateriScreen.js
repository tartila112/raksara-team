// Video Materi — memutar video materi, posisi tontonan, dan catatan materi.
// Pemilik: PJ-2.
// route.params: { materialId }
// Berkas video / URL langsung diputar dengan expo-video. Tautan YouTube dibuka di aplikasi YouTube
// (expo-video tidak bisa memutar halaman YouTube). Materi ditandai selesai saat video habis.
import { useCallback, useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useEvent, useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { Button, LoadingView, ProgressBar, Screen, StepHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { getMaterialDetail, getMaterialUrl, setMaterialCompleted, youtubeId, youtubeThumbnail } from '../../services/materi';
import { colors, fontSize, radius, spacing } from '../../theme';
import { MaterialActions, MateriTabs } from './MateriParts';

// 265 detik → '04:25'
function formatClock(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function NativeVideo({ url, onEnded }) {
  const player = useVideoPlayer(url, (instance) => {
    instance.timeUpdateEventInterval = 0.5;
  });
  const { currentTime } = useEvent(player, 'timeUpdate', { currentTime: player.currentTime });
  useEventListener(player, 'playToEnd', onEnded);
  const duration = player.duration || 0;

  return (
    <>
      <VideoView player={player} style={styles.video} nativeControls contentFit="contain" fullscreenOptions={{ enable: true }} />
      <View style={styles.timePill}>
        <Text style={styles.timeText}>
          {formatClock(currentTime)} / {formatClock(duration)}
        </Text>
        <ProgressBar value={duration ? currentTime / duration : 0} height={4} style={styles.timeBar} />
      </View>
    </>
  );
}

function YoutubeCard({ url }) {
  return (
    <>
      <Pressable
        onPress={() => Linking.openURL(url)}
        style={styles.video}
        accessibilityRole="button"
        accessibilityLabel="Tonton video di YouTube"
      >
        <Image source={{ uri: youtubeThumbnail(url) }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        <View style={styles.play}>
          <Ionicons name="play" size={26} color={colors.violet} />
        </View>
      </Pressable>
      <View style={styles.timePill}>
        <Text style={styles.timeText}>Video diputar di aplikasi YouTube</Text>
      </View>
    </>
  );
}

export default function VideoMateriScreen({ navigation, route }) {
  const { materialId } = route.params ?? {};
  const { role } = useAuth();
  const [detail, setDetail] = useState(null); // hasil getMaterialDetail + url
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const result = await getMaterialDetail(materialId);
      setDetail({ ...result, url: await getMaterialUrl(result.material) });
    } catch (e) {
      setError(e.message);
    }
  }, [materialId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleEnded = useCallback(() => {
    if (role !== 'siswa' || !detail || detail.isCompleted) return;
    setMaterialCompleted(detail.material.id, true)
      .then(() => setDetail((current) => (current ? { ...current, isCompleted: true } : current)))
      .catch(() => {});
  }, [role, detail]);

  if (!detail && !error) return <LoadingView />;

  if (!detail) {
    return (
      <Screen>
        <StepHeader />
        <Text style={styles.error}>{error}</Text>
        <Button title="Coba lagi" variant="outline" onPress={load} />
      </Screen>
    );
  }

  const { material, url } = detail;

  return (
    <Screen>
      <StepHeader step={`Bab ${detail.position}/${detail.total}`} />
      <Text style={styles.title}>Materi: {material.title}</Text>

      <MateriTabs detail={detail} active="video" navigation={navigation} />

      {material.type !== 'video' || !url ? (
        <View style={styles.video}>
          <Text style={styles.empty}>Materi ini tidak memiliki video.</Text>
        </View>
      ) : youtubeId(url) ? (
        <YoutubeCard url={url} />
      ) : (
        <NativeVideo url={url} onEnded={handleEnded} />
      )}

      <View style={styles.notes}>
        <Text style={styles.notesTitle}>Catatan materi</Text>
        <Text style={styles.notesText}>{material.description || 'Belum ada catatan untuk video ini.'}</Text>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <MaterialActions detail={detail} navigation={navigation} onCompleted={load} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text, marginBottom: spacing.lg },
  video: {
    height: 210,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  play: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { fontSize: fontSize.body, color: colors.textMuted },
  timePill: {
    backgroundColor: colors.lavender,
    borderRadius: radius.pill,
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    marginTop: spacing.sm + 2,
    marginBottom: spacing.md,
    alignItems: 'center',
  },
  timeText: { fontSize: fontSize.caption + 1, color: colors.textMuted },
  timeBar: { alignSelf: 'stretch', marginTop: spacing.xs },
  notes: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    backgroundColor: colors.primarySoft,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  notesTitle: { fontSize: fontSize.body, fontWeight: '700', color: colors.text, marginBottom: spacing.xs },
  notesText: { fontSize: fontSize.body, color: colors.textMuted, lineHeight: 20 },
  error: { color: colors.danger, fontSize: fontSize.caption, marginVertical: spacing.sm },
});
