// Materi Pustaka — membuka satu materi pustaka: memutar video/audio atau membuka modul.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// route.params: { itemId }
// Video berkas/URL langsung diputar expo-video; tautan YouTube dibuka di YouTube (atau tab baru di web).
// Audio diputar expo-audio. Video & audio otomatis ditandai selesai saat habis diputar.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Linking, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useEventListener } from 'expo';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useVideoPlayer, VideoView } from 'expo-video';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, EmptyState, InfoBox, LoadingView, ProgressBar, Screen, StepHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import {
  LIBRARY_TYPE_LABELS,
  getLibraryFileUrl,
  getLibraryItemDetail,
  setLibraryItemCompleted,
  youtubeId,
  youtubeThumbnail,
} from '../../services/pustaka';
import { fileNameFromPath } from '../../services/tugas';
import { colors, fonts, fontSize, gradients, radius, shadow, spacing } from '../../theme';
import { TYPE_ICONS, TYPE_TONES, formatClock, pustakaStyles } from './PustakaParts';
import { playFeedback } from '../../lib/feedback';

const SPEEDS = [1, 1.25, 1.5, 2, 0.75];

function VideoPlayer({ url, onEnded }) {
  const player = useVideoPlayer(url);
  useEventListener(player, 'playToEnd', onEnded);
  return <VideoView player={player} style={styles.media} nativeControls contentFit="contain" fullscreenOptions={{ enable: true }} />;
}

function YoutubeCard({ url }) {
  return (
    <>
      <Pressable onPress={() => Linking.openURL(url)} style={styles.media} accessibilityRole="button" accessibilityLabel="Tonton video di YouTube">
        <Image source={{ uri: youtubeThumbnail(url) }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        <View style={styles.play}>
          <Ionicons name="play" size={26} color={colors.primary} />
        </View>
      </Pressable>
      <View style={styles.mediaHintRow}>
        <Ionicons name="open-outline" size={13} color={colors.textMuted} />
        <Text style={styles.mediaHint}>Video dibuka di YouTube. Tandai selesai setelah menonton.</Text>
      </View>
    </>
  );
}

function AudioPlayerCard({ url, title, onEnded }) {
  const player = useAudioPlayer(url, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);
  const [speed, setSpeed] = useState(1);
  const ended = useRef(false);
  const duration = status.duration || 0;

  // Jeda saat pindah ke layar lain, supaya audio tidak terus berbunyi di belakang.
  useFocusEffect(
    useCallback(
      () => () => {
        try {
          player.pause();
        } catch {
          // Player sudah dilepas saat layar ditutup.
        }
      },
      [player]
    )
  );

  useEffect(() => {
    if (status.didJustFinish && !ended.current) {
      ended.current = true;
      onEnded();
    }
  }, [status.didJustFinish, onEnded]);

  function togglePlay() {
    if (status.playing) {
      player.pause();
      return;
    }
    // Setelah selesai, putar ulang dari awal.
    if (duration && status.currentTime >= duration - 0.5) player.seekTo(0);
    player.play();
  }

  function skip(seconds) {
    player.seekTo(Math.min(Math.max(status.currentTime + seconds, 0), duration || 0));
  }

  function changeSpeed() {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    player.setPlaybackRate(next);
    setSpeed(next);
  }

  return (
    <View style={styles.audio}>
      <LinearGradient colors={gradients.violet} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.audioArt}>
        <Ionicons name="headset" size={38} color={colors.white} />
      </LinearGradient>
      <Text style={styles.audioTitle} numberOfLines={2}>
        {title}
      </Text>

      <ProgressBar value={duration ? status.currentTime / duration : 0} height={6} style={styles.audioBar} />
      <View style={styles.audioTimes}>
        <Text style={styles.audioTime}>{formatClock(status.currentTime)}</Text>
        <Text style={styles.audioTime}>{status.isLoaded ? formatClock(duration) : 'Memuat…'}</Text>
      </View>

      <View style={styles.audioControls}>
        <Pressable
          onPress={() => skip(-10)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Mundur 10 detik"
          style={styles.skip}
        >
          <Ionicons name="play-back" size={22} color={colors.primaryDark} />
          <Text style={styles.skipText}>10 dtk</Text>
        </Pressable>
        <Pressable
          onPress={togglePlay}
          disabled={!status.isLoaded}
          accessibilityRole="button"
          accessibilityLabel={status.playing ? 'Jeda audio' : 'Putar audio'}
          style={({ pressed }) => [(pressed || !status.isLoaded) && pustakaStyles.pressed]}
        >
          <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.audioPlay}>
            <Ionicons name={status.playing ? 'pause' : 'play'} size={30} color={colors.white} />
          </LinearGradient>
        </Pressable>
        <Pressable
          onPress={() => skip(10)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Maju 10 detik"
          style={styles.skip}
        >
          <Ionicons name="play-forward" size={22} color={colors.primaryDark} />
          <Text style={styles.skipText}>10 dtk</Text>
        </Pressable>
      </View>

      <Pressable onPress={changeSpeed} style={styles.speed} accessibilityRole="button" accessibilityLabel="Ubah kecepatan putar">
        <Ionicons name="speedometer-outline" size={14} color={colors.primaryDark} />
        <Text style={styles.speedText}>Kecepatan {String(speed).replace('.', ',')}x</Text>
      </Pressable>
    </View>
  );
}

function ModulCard({ item, onOpen }) {
  return (
    <View style={[styles.media, styles.modul]}>
      <View style={styles.modulIcon}>
        <Ionicons name={TYPE_ICONS.modul} size={34} color={TYPE_TONES.modul.color} />
      </View>
      <Text style={styles.modulName} numberOfLines={2}>
        {fileNameFromPath(item.file_url) ?? 'Modul materi'}
      </Text>
      <Button title="Buka Modul" icon="open-outline" variant="secondary" onPress={onOpen} style={styles.modulButton} />
    </View>
  );
}

export default function MateriPustakaScreen({ navigation, route }) {
  const { itemId } = route.params ?? {};
  const { role } = useAuth();
  const isAdmin = role === 'admin';
  const [detail, setDetail] = useState(null); // hasil getLibraryItemDetail + url
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const result = await getLibraryItemDetail(itemId);
      const url = await getLibraryFileUrl(result.item).catch(() => null);
      setDetail({ ...result, url });
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, [itemId]);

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

  const markCompleted = useCallback(async () => {
    if (isAdmin || !detail || detail.isCompleted) return;
    await setLibraryItemCompleted(detail.item.id, true);
    playFeedback('materi');
    setDetail((current) => (current ? { ...current, isCompleted: true } : current));
  }, [isAdmin, detail]);

  const handleEnded = useCallback(() => {
    markCompleted().catch(() => {});
  }, [markCompleted]);

  async function run(action) {
    setError(null);
    setSaving(true);
    try {
      await action();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function openModul() {
    try {
      const url = detail.url ?? (await getLibraryFileUrl(detail.item));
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

  const { item, url, next, previous, isCompleted } = detail;

  let media;
  if (!url) {
    media = (
      <View style={styles.media}>
        <Ionicons name="cloud-offline-outline" size={30} color={colors.textMuted} />
        <Text style={styles.empty}>Berkas materi tidak bisa dimuat.</Text>
      </View>
    );
  } else if (item.type === 'audio') {
    media = <AudioPlayerCard url={url} title={item.title} onEnded={handleEnded} />;
  } else if (item.type === 'video') {
    media = youtubeId(url) ? <YoutubeCard url={url} /> : <VideoPlayer url={url} onEnded={handleEnded} />;
  } else {
    media = <ModulCard item={item} onOpen={openModul} />;
  }

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <StepHeader step={`Materi ${detail.position}/${detail.total}`} />
      <Badge
        label={LIBRARY_TYPE_LABELS[item.type]}
        tone={TYPE_TONES[item.type].tone}
        icon={TYPE_ICONS[item.type]}
        style={styles.badge}
      />
      <Text style={pustakaStyles.title}>{item.title}</Text>
      <Text style={[pustakaStyles.subtitle, styles.subtitle]}>{[item.topic?.subject, item.topic?.title].filter(Boolean).join(' · ')}</Text>

      {media}

      <View style={styles.notes}>
        <View style={styles.notesBar} />
        <View style={styles.notesBody}>
          <Text style={pustakaStyles.eyebrow}>CATATAN MATERI</Text>
          <Text style={styles.notesText}>{item.description || 'Belum ada catatan untuk materi ini.'}</Text>
        </View>
      </View>

      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}
      <View style={pustakaStyles.spacer} />

      {isAdmin ? (
        <Button
          title="Ubah Materi"
          icon="create-outline"
          onPress={() => navigation.navigate(ROUTES.FORM_MATERI_PUSTAKA, { itemId: item.id })}
          style={pustakaStyles.gap}
        />
      ) : isCompleted ? (
        <View style={styles.done}>
          <View style={styles.doneIcon}>
            <Ionicons name="checkmark" size={14} color={colors.white} />
          </View>
          <Text style={styles.doneText}>Materi ini sudah kamu selesaikan</Text>
        </View>
      ) : (
        <Button
          title="Tandai Selesai"
          icon="checkmark-circle"
          loading={saving}
          onPress={() => run(markCompleted)}
          style={pustakaStyles.gap}
        />
      )}

      <View style={styles.navRow}>
        {previous ? (
          <Button
            title="Sebelumnya"
            variant="outline"
            onPress={() => navigation.replace(ROUTES.MATERI_PUSTAKA, { itemId: previous.id })}
            style={styles.navButton}
          />
        ) : null}
        {next ? (
          <Button
            title="Berikutnya"
            icon="arrow-forward"
            variant={isCompleted || isAdmin ? 'primary' : 'secondary'}
            onPress={() => navigation.replace(ROUTES.MATERI_PUSTAKA, { itemId: next.id })}
            style={styles.navButton}
          />
        ) : (
          <Button
            title="Kembali ke Topik"
            variant="secondary"
            onPress={() => navigation.navigate(ROUTES.DETAIL_TOPIK, { topicId: item.topic_id })}
            style={styles.navButton}
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },
  badge: { alignSelf: 'flex-start', marginBottom: spacing.sm },
  subtitle: { marginBottom: spacing.md },
  media: {
    height: 210,
    borderRadius: radius.xl,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    gap: spacing.sm,
    ...shadow.soft,
  },
  mediaHintRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: spacing.sm },
  mediaHint: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted },
  empty: { fontFamily: fonts.semibold, fontSize: fontSize.body, color: colors.textMuted },
  play: {
    width: 58,
    height: 58,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  audio: {
    borderRadius: radius.xl,
    backgroundColor: colors.white,
    padding: spacing.lg,
    alignItems: 'center',
    ...shadow.soft,
  },
  audioArt: { width: 92, height: 92, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  audioTitle: { fontFamily: fonts.black, fontSize: fontSize.subtitle, color: colors.text, textAlign: 'center', marginTop: spacing.md },
  audioBar: { alignSelf: 'stretch', marginTop: spacing.lg },
  audioTimes: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs },
  audioTime: { fontFamily: fonts.bold, fontSize: fontSize.caption, color: colors.textMuted },
  audioControls: { flexDirection: 'row', alignItems: 'center', gap: spacing.xl, marginTop: spacing.md },
  skip: { alignItems: 'center' },
  skipText: { fontFamily: fonts.bold, fontSize: fontSize.caption - 2, color: colors.textMuted, marginTop: 1 },
  audioPlay: { width: 68, height: 68, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', ...shadow.strong },
  speed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: spacing.md,
    backgroundColor: colors.lavender,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  speedText: { fontFamily: fonts.bold, fontSize: fontSize.caption, color: colors.primaryDark },

  modul: { padding: spacing.md, backgroundColor: colors.cream, gap: 0 },
  modulIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modulName: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text, marginTop: spacing.sm, textAlign: 'center' },
  modulButton: { marginTop: spacing.md, paddingHorizontal: spacing.xl },

  notes: {
    flexDirection: 'row',
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#F1ECFB',
    marginTop: spacing.md,
    ...shadow.soft,
  },
  notesBar: { width: 5, backgroundColor: colors.primary },
  notesBody: { flex: 1, padding: spacing.md },
  notesText: { fontFamily: fonts.regular, fontSize: fontSize.body, color: colors.text, lineHeight: 21, marginTop: spacing.sm },

  done: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm + 4,
    borderRadius: radius.pill,
    backgroundColor: colors.mint,
    marginBottom: spacing.sm + 2,
  },
  doneIcon: {
    width: 22,
    height: 22,
    borderRadius: radius.pill,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption + 1, color: colors.successDark },
  navRow: { flexDirection: 'row', gap: spacing.sm },
  navButton: { flex: 1 },
});