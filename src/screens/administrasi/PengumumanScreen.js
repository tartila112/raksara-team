// Pengumuman Kelas — daftar pengumuman dari semua kelas pengguna. Dipakai siswa dan guru.
// Pemilik: PJ-1 (Annisa).
// Siswa: hanya membaca. Guru: + Buat Pengumuman dan hapus pengumuman.
// Params opsional: { notice } — pesan sukses dari Buat Pengumuman.
import { useCallback, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, Button, Card, EmptyState, InfoBox, LoadingView, Screen, ScreenHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { deleteAnnouncement, formatDateTime, getAnnouncements } from '../../services/administrasi';
import { colors, fonts, fontSize, gradients, radius, spacing } from '../../theme';
import { toneFor } from '../../theme/tones';

const ALL = 'all';

export default function PengumumanScreen({ navigation, route }) {
  const { role } = useAuth();
  const isGuru = role === 'guru';

  const [announcements, setAnnouncements] = useState(null); // null = sedang dimuat
  const [filter, setFilter] = useState(ALL); // id kelas atau ALL
  const [expanded, setExpanded] = useState({}); // { [id]: true } = isi ditampilkan penuh
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState(route.params?.notice ?? null);

  const load = useCallback(async () => {
    try {
      setAnnouncements(await getAnnouncements());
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
    setNotice(null);
    await load();
    setRefreshing(false);
  }

  function toggleExpanded(id) {
    setExpanded((current) => ({ ...current, [id]: !current[id] }));
  }

  function handleDelete(item) {
    Alert.alert('Hapus pengumuman?', `“${item.title}” akan dihapus dan tidak terlihat lagi oleh siswa.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteAnnouncement(item.id);
            setNotice(null);
            await load();
          } catch (e) {
            setError(e.message);
          }
        },
      },
    ]);
  }

  if (announcements === null && !error) return <LoadingView />;

  const all = announcements ?? [];
  // Daftar kelas untuk filter, diambil dari pengumuman yang ada (unik, urut nama).
  const classes = [...new Map(all.filter((item) => item.class).map((item) => [item.class.id, item.class])).values()].sort(
    (a, b) => a.name.localeCompare(b.name, 'id')
  );
  const items = filter === ALL ? all : all.filter((item) => item.class_id === filter);

  return (
    <Screen edges={['bottom']} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <ScreenHeader
        subtitle={isGuru ? 'Pengumuman yang kamu kirim ke kelas-kelasmu.' : 'Informasi terbaru dari guru di kelas yang kamu ikuti.'}
        style={styles.intro}
      />

      {notice ? <InfoBox tone="mint" title="Berhasil" message={notice} style={styles.gap} /> : null}
      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      {isGuru ? (
        <Button
          title="Buat Pengumuman"
          icon="add"
          onPress={() => navigation.navigate(ROUTES.BUAT_PENGUMUMAN, filter === ALL ? undefined : { classId: filter })}
          style={styles.gap}
        />
      ) : null}

      {classes.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
          style={styles.filterScroll}
        >
          {[{ id: ALL, name: 'Semua' }, ...classes].map((kelas) => {
            const selected = filter === kelas.id;
            return (
              <Pressable
                key={kelas.id}
                onPress={() => setFilter(kelas.id)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                {selected ? (
                  <LinearGradient colors={gradients.violet} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.chip}>
                    <Text style={[styles.chipText, styles.chipTextSelected]}>{kelas.name}</Text>
                  </LinearGradient>
                ) : (
                  <View style={[styles.chip, styles.chipIdle]}>
                    <Text style={styles.chipText}>{kelas.name}</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {!error && items.length === 0 ? (
        <EmptyState
          title="Belum ada pengumuman"
          message={isGuru ? 'Tekan “Buat Pengumuman” untuk mengirim informasi ke siswa.' : 'Pengumuman dari guru akan muncul di sini.'}
        />
      ) : null}

      {items.map((item) => {
        const isOpen = Boolean(expanded[item.id]);
        const isLong = item.content.length > 160 || item.content.split('\n').length > 4;
        const tone = toneFor(item.class?.subject ?? item.class?.name);
        return (
          <Card key={item.id} style={styles.card}>
            <View style={[styles.stripe, { backgroundColor: tone.color }]} />
            <View style={styles.cardHeader}>
              <View style={[styles.classBadge, { backgroundColor: tone.bg }]}>
                <Ionicons name="megaphone" size={12} color={tone.ink} />
                <Text style={[styles.classBadgeText, { color: tone.ink }]} numberOfLines={1}>
                  {item.class?.name ?? 'Kelas'}
                </Text>
              </View>
              <Text style={styles.date}>{formatDateTime(item.created_at)}</Text>
            </View>

            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.body} numberOfLines={isOpen ? undefined : 4}>
              {item.content}
            </Text>

            <View style={styles.cardFooter}>
              <Avatar name={item.author?.full_name ?? 'Guru'} size={26} />
              <Text style={styles.author} numberOfLines={1}>
                {item.author?.full_name ?? 'Guru'}
              </Text>
              {isLong ? (
                <Pressable onPress={() => toggleExpanded(item.id)} hitSlop={8}>
                  <Text style={styles.link}>{isOpen ? 'Tutup' : 'Selengkapnya'}</Text>
                </Pressable>
              ) : null}
              {isGuru ? (
                <Pressable
                  onPress={() => handleDelete(item)}
                  hitSlop={8}
                  style={styles.deleteButton}
                  accessibilityRole="button"
                  accessibilityLabel="Hapus pengumuman"
                >
                  <Ionicons name="trash-outline" size={16} color={colors.danger} />
                </Pressable>
              ) : null}
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { marginBottom: spacing.md },
  gap: { marginBottom: spacing.md },

  filterScroll: { flexGrow: 0, marginHorizontal: -spacing.lg, marginBottom: spacing.md },
  filters: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  chip: { paddingVertical: spacing.xs + 3, paddingHorizontal: spacing.md, borderRadius: radius.pill },
  chipIdle: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.lavenderBorder },
  chipText: { fontFamily: fonts.bold, fontSize: fontSize.caption + 1, color: colors.text },
  chipTextSelected: { color: colors.white },

  card: { overflow: 'hidden', paddingLeft: spacing.md + 6 },
  stripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  classBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
    marginRight: spacing.sm,
    paddingVertical: 3,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
  },
  classBadgeText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1 },
  date: { fontFamily: fonts.semibold, fontSize: fontSize.caption - 1, color: colors.textMuted },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.subtitle, color: colors.text, marginBottom: spacing.xs },
  body: { fontFamily: fonts.regular, fontSize: fontSize.body, color: colors.text, lineHeight: 21 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.md, gap: spacing.sm },
  author: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted },
  link: { fontFamily: fonts.extrabold, fontSize: fontSize.caption, color: colors.primary },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.rose,
  },
});