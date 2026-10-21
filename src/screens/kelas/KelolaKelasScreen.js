// Kelola Kelas — tab "Kelas" guru: daftar kelas, kode kelas, jumlah siswa, dan akses ke anggota.
// Pemilik: PJ-1 (Annisa).
import { useCallback, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Button, Card, EmptyState, LoadingView } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { deleteClass, getTeachingClassesWithCounts } from '../../services/kelas';
import { colors, fontSize, radius, spacing } from '../../theme';

// 'AB12CD' → 'AB1 2CD' agar mudah dibacakan ke siswa. Input tetap menerima tanpa spasi.
function formatCode(code) {
  return code ? `${code.slice(0, 3)} ${code.slice(3)}` : '-';
}

export default function KelolaKelasScreen({ navigation }) {
  const [classes, setClasses] = useState(null); // null = sedang dimuat
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setClasses(await getTeachingClassesWithCounts());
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

  async function shareCode(kelas) {
    try {
      await Share.share({
        message: `Gabung ke kelas ${kelas.name} (${kelas.subject}) di RAKSARA dengan kode: ${kelas.class_code}`,
      });
    } catch (e) {
      setError(e.message);
    }
  }

  function handleDelete(kelas) {
    Alert.alert(
      'Hapus kelas?',
      `Kelas ${kelas.name} beserta materi, tugas, jadwal, pengumuman, dan presensinya akan dihapus permanen.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteClass(kelas.id);
              await load();
            } catch (e) {
              setError(e.message);
            }
          },
        },
      ]
    );
  }

  if (classes === null && !error) return <LoadingView />;

  const items = classes ?? [];

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
    >
      <Text style={styles.title}>Kelas Saya</Text>
      <Text style={styles.subtitle}>Bagikan kode kelas ke siswa agar mereka bisa bergabung.</Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button title="+ Buat Kelas" onPress={() => navigation.navigate(ROUTES.BUAT_KELAS)} style={styles.gapLarge} />

      {!error && items.length === 0 ? (
        <EmptyState title="Belum ada kelas" message="Tekan “+ Buat Kelas” untuk membuat kelas pertamamu." />
      ) : null}

      {items.map((kelas) => (
        <Card key={kelas.id}>
          <Text style={styles.className}>{kelas.name}</Text>
          <Text style={styles.meta}>
            {[kelas.subject, kelas.academic_year].filter(Boolean).join(' · ')}
          </Text>

          <View style={styles.codeBox}>
            <View>
              <Text style={styles.codeLabel}>Kode kelas</Text>
              <Text style={styles.code} selectable>
                {formatCode(kelas.class_code)}
              </Text>
            </View>
            <Pressable onPress={() => shareCode(kelas)} hitSlop={8} accessibilityRole="button">
              <Text style={styles.link}>Bagikan</Text>
            </Pressable>
          </View>

          <View style={styles.footer}>
            <Pressable
              onPress={() =>
                navigation.navigate(ROUTES.ANGGOTA_KELAS, {
                  classId: kelas.id,
                  className: kelas.name,
                  classCode: kelas.class_code,
                })
              }
              hitSlop={8}
              accessibilityRole="button"
              style={styles.membersButton}
            >
              <Text style={styles.link}>Anggota ({kelas.memberCount} siswa) ›</Text>
            </Pressable>
            <Pressable onPress={() => handleDelete(kelas)} hitSlop={8} accessibilityRole="button">
              <Text style={styles.deleteText}>Hapus</Text>
            </Pressable>
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: spacing.lg, backgroundColor: colors.background },
  title: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs, marginBottom: spacing.lg },
  error: { color: colors.danger, fontSize: fontSize.caption, marginBottom: spacing.md },
  gapLarge: { marginBottom: spacing.lg },

  className: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.lavender,
  },
  codeLabel: { fontSize: fontSize.caption, color: colors.textMuted },
  code: { fontSize: fontSize.title, fontWeight: '700', color: colors.primaryDark, letterSpacing: 2 },
  footer: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.md },
  membersButton: { flex: 1 },
  link: { fontSize: fontSize.body, fontWeight: '700', color: colors.primaryDark },
  deleteText: { fontSize: fontSize.body, fontWeight: '600', color: colors.danger },
});