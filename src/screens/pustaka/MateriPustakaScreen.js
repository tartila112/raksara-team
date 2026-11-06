// Materi Pustaka — membuka satu materi pustaka: memutar video/audio atau membuka modul.
// Pemilik: PJ-2.
// route.params: { itemId }
// Video berkas/URL langsung diputar expo-video; tautan YouTube dibuka di YouTube (atau tab baru di web).
// Audio diputar expo-audio. Video & audio otomatis ditandai selesai saat habis diputar.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Linking, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useEventListener } from 'expo';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, LoadingView, ProgressBar, Screen, StepHeader } from '../../components';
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
import { colors, fontSize, radius, spacing } from '../../theme';
import { TYPE_ICONS, TYPE_TONES, formatClock, pustakaStyles } from './PustakaParts';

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
          <Ionicons name="play" size={26} color={colors.violet} />
        </View>
      </Pressable>
      <Text style={styles.mediaHint}>Video dibuka di YouTube. Tandai selesai setelah menonton.</Text>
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
      <View style={styles.audioArt}>
        <Ionicons name="headset" size={40} color={colors.skyText} />
      </View>
      <Text style={styles.audioTitle} numberOfLines={2}>
        {title}
      </Text>

      <ProgressBar value={duration ? status.currentTime / duration : 0} height={6} style={styles.audioBar} />
      <View style={styles.audioTimes}>
        <Text style={styles.audioTime}>{formatClock(status.currentTime)}</Text>
        <Text style={styles.audioTime}>{status.isLoaded ? formatClock(duration) : 'Memuat…'}</Text>
      </View>

      <View style={styles.audioControls}>
        <Pressable onPress={() => skip(-10)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Mundur 10 detik">
          <Ionicons name="play-back" size={26} color={colors.text} />
          <Text style={styles.skipText}>10 dtk</Text>
        </Pressable>
        <Pressable
          onPress={togglePlay}
          disabled={!status.isLoaded}
          accessibilityRole="button"
          accessibilityLabel={status.playing ? 'Jeda audio' : 'Putar audio'}
          style={({ pressed }) => [styles.audioPlay, (pressed || !status.isLoaded) && pustakaStyles.pressed]}
        >
          <Ionicons name={status.playing ? 'pause' : 'play'} size={30} color={colors.background} />
        </Pressable>
        <Pressable onPress={() => skip(10)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Maju 10 detik">
          <Ionicons name="play-forward" size={26} color={colors.text} />
          <Text style={styles.skipText}>10 dtk</Text>
        </Pressable>
      </View>

      <Pressable onPress={changeSpeed} style={styles.speed} accessibilityRole="button" accessibilityLabel="Ubah kecepatan putar">
        <Text style={styles.speedText}>Kecepatan {String(speed).replace('.', ',')}×</Text>
      </Pressable>
    </View>
  );
}

function ModulCard({ item, onOpen }) {
  return (
    <View style={[styles.media, styles.modul]}>
      <Ionicons name={TYPE_ICONS.modul} size={40} color={TYPE_TONES.modul.color} />
      <Text style={styles.modulName} numberOfLines={2}>
        {fileNameFromPath(item.file_url) ?? 'Modul materi'}
      </Text>
      <Button title="Buka Modul" variant="secondary" onPress={onOpen} style={styles.modulButton} />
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
    setError(null);
    try {
      const result = await getLibraryItemDetail(itemId);
      const url = await getLibraryFileUrl(result.item).catch(() => null);
      setDetail({ ...result, url });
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
        <Text style={pustakaStyles.error}>{error}</Text>
        <Button title="Coba lagi" variant="outline" onPress={load} />
      </Screen>
    );
  }

  const { item, url, next, previous, isCompleted } = detail;

  let media;
  if (!url) {
    media = (
      <View style={styles.media}>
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
      <Badge label={LIBRARY_TYPE_LABELS[item.type]} tone={TYPE_TONES[item.type].tone} style={styles.badge} />
      <Text style={pustakaStyles.title}>{item.title}</Text>
      <Text style={[pustakaStyles.subtitle, styles.subtitle]}>{[item.topic?.subject, item.topic?.title].filter(Boolean).join(' · ')}</Text>

      {media}

      <View style={styles.notes}>
        <Text style={styles.notesTitle}>Catatan materi</Text>
        <Text style={styles.notesText}>{item.description || 'Belum ada catatan untuk materi ini.'}</Text>
      </View>

      {error ? <Text style={pustakaStyles.error}>{error}</Text> : null}
      <View style={pustakaStyles.spacer} />

      {isAdmin ? (
        <Button
          title="Ubah Materi"
          onPress={() => navigation.navigate(ROUTES.FORM_MATERI_PUSTAKA, { itemId: item.id })}
          style={pustakaStyles.gap}
        />
      ) : isCompleted ? (
        <View style={styles.done}>
          <Ionicons name="checkmark-circle" size={18} color={colors.successDark} />
          <Text style={styles.doneText}>Materi ini sudah kamu selesaikan</Text>
        </View>
      ) : (
        <Button title="Tandai Selesai" loading={saving} onPress={() => run(markCompleted)} style={pustakaStyles.gap} />
      )}

      <View style={styles.navRow}>
        {previous ? (
          <Button
            title="← Sebelumnya"
            variant="outline"
            onPress={() => navigation.replace(ROUTES.MATERI_PUSTAKA, { itemId: previous.id })}
            style={styles.navButton}
          />
        ) : null}
        {next ? (
          <Button
            title="Berikutnya →"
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
  badge: { marginBottom: spacing.sm },
  subtitle: { marginBottom: spacing.md },
  media: {
    height: 210,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  mediaHint: { fontSize: fontSize.caption, color: colors.textMuted, textAlign: 'center', marginTop: spacing.sm },
  empty: { fontSize: fontSize.body, color: colors.textMuted },
  play: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  audio: { borderRadius: radius.lg, backgroundColor: colors.sky, padding: spacing.lg, alignItems: 'center' },
  audioArt: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioTitle: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.text, textAlign: 'center', marginTop: spacing.md },
  audioBar: { alignSelf: 'stretch', marginTop: spacing.lg, backgroundColor: 'rgba(255,255,255,0.8)' },
  audioTimes: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs },
  audioTime: { fontSize: fontSize.caption, color: colors.skyText },
  audioControls: { flexDirection: 'row', alignItems: 'center', gap: spacing.xl, marginTop: spacing.md },
  skipText: { fontSize: fontSize.caption - 2, color: colors.textMuted, textAlign: 'center' },
  audioPlay: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  speed: {
    marginTop: spacing.md,
    backgroundColor: colors.background,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  speedText: { fontSize: fontSize.caption, fontWeight: '600', color: colors.skyText },

  modul: { padding: spacing.md, backgroundColor: colors.cream, borderColor: colors.creamBorder },
  modulName: { fontSize: fontSize.body, fontWeight: '700', color: colors.text, marginTop: spacing.sm, textAlign: 'center' },
  modulButton: { marginTop: spacing.md, paddingHorizontal: spacing.xl },

  notes: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    backgroundColor: colors.primarySoft,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  notesTitle: { fontSize: fontSize.body, fontWeight: '700', color: colors.text, marginBottom: spacing.xs },
  notesText: { fontSize: fontSize.body, color: colors.textMuted, lineHeight: 20 },

  done: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.md },
  doneText: { fontSize: fontSize.caption + 1, color: colors.successDark, fontWeight: '600' },
  navRow: { flexDirection: 'row', gap: spacing.sm },
  navButton: { flex: 1 },
});
