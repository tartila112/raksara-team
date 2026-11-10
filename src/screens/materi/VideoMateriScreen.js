// Video Materi — memutar video materi, posisi tontonan, dan catatan materi.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// route.params: { materialId }
// Berkas video / URL langsung diputar dengan expo-video. Tautan YouTube dibuka di aplikasi YouTube
// (expo-video tidak bisa memutar halaman YouTube). Materi ditandai selesai saat video habis.
import { useCallback, useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useEvent, useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, EmptyState, InfoBox, LoadingView, ProgressBar, Screen, StepHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { getMaterialDetail, getMaterialUrl, setMaterialCompleted, youtubeId, youtubeThumbnail } from '../../services/materi';
import { colors, fonts, fontSize, radius, shadow, spacing } from '../../theme';
import { MaterialActions, MateriTabs } from './MateriParts';
import { playFeedback } from '../../lib/feedback';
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
      <View style={styles.timeRow}>
        <Ionicons name="time-outline" size={14} color={colors.primary} />
        <Text style={styles.timeText}>
          {formatClock(currentTime)} / {formatClock(duration)}
        </Text>
        <ProgressBar value={duration ? currentTime / duration : 0} height={5} style={styles.timeBar} />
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
          <Ionicons name="play" size={26} color={colors.primary} />
        </View>
      </Pressable>
      <View style={styles.timeRow}>
        <Ionicons name="logo-youtube" size={16} color={colors.danger} />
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
    try {
      const result = await getMaterialDetail(materialId);
      setDetail({ ...result, url: await getMaterialUrl(result.material) });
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

  const handleEnded = useCallback(() => {
    if (role !== 'siswa' || !detail || detail.isCompleted) return;
    setMaterialCompleted(detail.material.id, true)
            .then(() => {
        playFeedback('materi');
        setDetail((current) => (current ? { ...current, isCompleted: true } : current));
      })
      .catch(() => {});
  }, [role, detail]);

  if (!detail && !error) return <LoadingView />;

  if (!detail) {
    return (
      <Screen>
        <StepHeader />
        <EmptyState title="Video gagal dimuat" message={error} mood="sad" />
        <Button title="Coba lagi" variant="secondary" onPress={load} />
      </Screen>
    );
  }

  const { material, url } = detail;

  return (
    <Screen>
      <StepHeader step={`Bab ${detail.position}/${detail.total}`} />
      <Text style={styles.title}>{material.title}</Text>
      {material.class?.subject ? <Text style={styles.subtitle}>{material.class.subject}</Text> : null}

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

      <Card>
        <View style={styles.notesHead}>
          <View style={styles.notesIcon}>
            <Ionicons name="reader-outline" size={16} color={colors.primary} />
          </View>
          <Text style={styles.notesTitle}>Catatan materi</Text>
        </View>
        <Text style={styles.notesText}>{material.description || 'Belum ada catatan untuk video ini.'}</Text>
      </Card>
      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      <MaterialActions detail={detail} navigation={navigation} onCompleted={load} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },
  title: { fontFamily: fonts.black, fontSize: fontSize.heading, color: colors.text },
  subtitle: { fontFamily: fonts.semibold, fontSize: fontSize.caption + 1, color: colors.textMuted, marginTop: 2, marginBottom: spacing.md },
  video: {
    height: 210,
    borderRadius: radius.xl,
    backgroundColor: colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginTop: spacing.xs,
  },
  play: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.strong,
  },
  empty: { fontFamily: fonts.semibold, fontSize: fontSize.body, color: colors.white },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginTop: spacing.sm + 2,
    marginBottom: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    ...shadow.soft,
  },
  timeText: { fontFamily: fonts.bold, fontSize: fontSize.caption + 1, color: colors.text },
  timeBar: { flex: 1 },
  notesHead: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  notesIcon: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  notesTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text },
  notesText: { fontFamily: fonts.regular, fontSize: fontSize.body, color: colors.text, lineHeight: 22 },
});