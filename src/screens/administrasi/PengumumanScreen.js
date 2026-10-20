// Pengumuman Kelas — daftar pengumuman dari semua kelas pengguna. Dipakai siswa dan guru.
// Pemilik: PJ-1 (Annisa).
// Siswa: hanya membaca. Guru: + Buat Pengumuman dan hapus pengumuman.
// Params opsional: { notice } — pesan sukses dari Buat Pengumuman.
import { useCallback, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Button, Card, EmptyState, InfoBox, LoadingView } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { deleteAnnouncement, formatDateTime, getAnnouncements } from '../../services/administrasi';
import { colors, fontSize, radius, spacing } from '../../theme';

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
    setError(null);
    try {
      setAnnouncements(await getAnnouncements());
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
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
    >
      <Text style={styles.title}>Pengumuman Kelas</Text>
      <Text style={styles.subtitle}>
        {isGuru ? 'Pengumuman yang kamu kirim ke kelas-kelasmu.' : 'Informasi terbaru dari guru di kelas yang kamu ikuti.'}
      </Text>

      {notice ? <InfoBox tone="mint" title="Berhasil" message={notice} style={styles.gapLarge} /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {isGuru ? (
        <Button
          title="+ Buat Pengumuman"
          onPress={() => navigation.navigate(ROUTES.BUAT_PENGUMUMAN, filter === ALL ? undefined : { classId: filter })}
          style={styles.gapLarge}
        />
      ) : null}

      {classes.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {[{ id: ALL, name: 'Semua' }, ...classes].map((kelas) => {
            const selected = filter === kelas.id;
            return (
              <Pressable
                key={kelas.id}
                onPress={() => setFilter(kelas.id)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.chip, selected && styles.chipSelected]}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{kelas.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {!error && items.length === 0 ? (
        <EmptyState
          title="Belum ada pengumuman"
          message={isGuru ? 'Tekan “+ Buat Pengumuman” untuk mengirim informasi ke siswa.' : 'Pengumuman dari guru akan muncul di sini.'}
        />
      ) : null}

      {items.map((item) => {
        const isOpen = Boolean(expanded[item.id]);
        const isLong = item.content.length > 160 || item.content.split('\n').length > 4;
        return (
          <Card key={item.id}>
            <View style={styles.cardHeader}>
              <View style={styles.classBadge}>
                <Text style={styles.classBadgeText} numberOfLines={1}>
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
              <Text style={styles.author}>{item.author?.full_name ?? 'Guru'}</Text>
              {isLong ? (
                <Pressable onPress={() => toggleExpanded(item.id)} hitSlop={8}>
                  <Text style={styles.link}>{isOpen ? 'Tutup' : 'Selengkapnya'}</Text>
                </Pressable>
              ) : null}
              {isGuru ? (
                <Pressable onPress={() => handleDelete(item)} hitSlop={8} style={styles.deleteButton}>
                  <Text style={styles.deleteText}>Hapus</Text>
                </Pressable>
              ) : null}
            </View>
          </Card>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: spacing.lg, backgroundColor: colors.background },
  title: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs, marginBottom: spacing.lg },
  error: { color: colors.danger, fontSize: fontSize.caption, marginBottom: spacing.md },
  gapLarge: { marginBottom: spacing.lg },

  filters: { gap: spacing.sm, paddingBottom: spacing.md },
  chip: {
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    backgroundColor: colors.background,
  },
  chipSelected: { backgroundColor: colors.dark, borderColor: colors.dark },
  chipText: { fontSize: fontSize.caption, fontWeight: '600', color: colors.text },
  chipTextSelected: { color: colors.background },

  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  classBadge: {
    flexShrink: 1,
    marginRight: spacing.sm,
    paddingVertical: 2,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
  },
  classBadgeText: { fontSize: fontSize.caption, fontWeight: '700', color: colors.primaryDark },
  date: { fontSize: fontSize.caption, color: colors.textMuted },
  cardTitle: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.text, marginBottom: spacing.xs },
  body: { fontSize: fontSize.body, color: colors.text, lineHeight: 20 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm },
  author: { flex: 1, fontSize: fontSize.caption, color: colors.textMuted },
  link: { fontSize: fontSize.caption, fontWeight: '700', color: colors.primaryDark },
  deleteButton: { marginLeft: spacing.md },
  deleteText: { fontSize: fontSize.caption, fontWeight: '700', color: colors.danger },
});