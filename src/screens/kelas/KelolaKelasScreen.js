// Kelola Kelas — tab "Kelas" guru: daftar kelas, kode kelas, jumlah siswa, dan akses ke anggota.
// Pemilik: PJ-1 (Annisa).
import { useCallback, useState } from 'react';
import { Alert, Pressable, RefreshControl, Share, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, EmptyState, InfoBox, LoadingView, Screen, ScreenHeader } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { deleteClass, getTeachingClassesWithCounts } from '../../services/kelas';
import { colors, fonts, fontSize, radius, spacing } from '../../theme';
import { toneFor } from '../../theme/tones';

// 'AB12CD' → 'AB1 2CD' agar mudah dibacakan ke siswa. Input tetap menerima tanpa spasi.
function formatCode(code) {
  return code ? `${code.slice(0, 3)} ${code.slice(3)}` : '-';
}

export default function KelolaKelasScreen({ navigation }) {
  const [classes, setClasses] = useState(null); // null = sedang dimuat
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setClasses(await getTeachingClassesWithCounts());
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
    <Screen edges={[]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <ScreenHeader subtitle="Bagikan kode kelas ke siswa agar mereka bisa bergabung." style={styles.intro} />

      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      <Button title="Buat Kelas" icon="add" onPress={() => navigation.navigate(ROUTES.BUAT_KELAS)} style={styles.gapLarge} />

      {!error && items.length === 0 ? (
        <EmptyState title="Belum ada kelas" message="Tekan “Buat Kelas” untuk membuat kelas pertamamu." />
      ) : null}

      {items.map((kelas) => {
        const tone = toneFor(kelas.subject);
        const openMembers = () =>
          navigation.navigate(ROUTES.ANGGOTA_KELAS, {
            classId: kelas.id,
            className: kelas.name,
            classCode: kelas.class_code,
          });
        return (
          <Card key={kelas.id} style={styles.card}>
            <View style={[styles.cardTop, { backgroundColor: tone.bg }]}>
              <View style={styles.classIcon}>
                <Ionicons name="school" size={20} color={tone.ink} />
              </View>
              <View style={styles.classText}>
                <Text style={[styles.className, { color: tone.ink }]} numberOfLines={1}>
                  {kelas.name}
                </Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {[kelas.subject, kelas.academic_year].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <Pressable
                onPress={() => handleDelete(kelas)}
                hitSlop={8}
                style={styles.deleteButton}
                accessibilityRole="button"
                accessibilityLabel={`Hapus kelas ${kelas.name}`}
              >
                <Ionicons name="trash-outline" size={16} color={colors.danger} />
              </Pressable>
            </View>

            <View style={styles.cardBody}>
              <View style={styles.codeBox}>
                <View style={styles.codeText}>
                  <Text style={styles.codeLabel}>Kode kelas</Text>
                  <Text style={styles.code} selectable>
                    {formatCode(kelas.class_code)}
                  </Text>
                </View>
                <Pressable
                  onPress={() => shareCode(kelas)}
                  style={({ pressed }) => [styles.shareButton, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel="Bagikan kode kelas"
                >
                  <Ionicons name="share-social" size={16} color={colors.white} />
                  <Text style={styles.shareText}>Bagikan</Text>
                </Pressable>
              </View>

              <Pressable
                onPress={openMembers}
                style={({ pressed }) => [styles.membersRow, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <View style={styles.membersIcon}>
                  <Ionicons name="people" size={16} color={colors.primary} />
                </View>
                <Text style={styles.membersText}>{kelas.memberCount} siswa bergabung</Text>
                <Text style={styles.membersLink}>Lihat anggota</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.primary} />
              </Pressable>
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
  gapLarge: { marginBottom: spacing.lg },
  pressed: { opacity: 0.75 },

  card: { padding: 0, overflow: 'hidden' },
  cardTop: { flexDirection: 'row', alignItems: 'center', padding: spacing.md },
  classIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  classText: { flex: 1, marginHorizontal: spacing.md },
  className: { fontFamily: fonts.black, fontSize: fontSize.subtitle + 1 },
  meta: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
  deleteButton: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cardBody: { padding: spacing.md },
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md - 4,
    paddingLeft: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.lavenderBorder,
    backgroundColor: '#FBF9FF',
  },
  codeText: { flex: 1 },
  codeLabel: { fontFamily: fonts.bold, fontSize: fontSize.caption - 1, color: colors.textMuted },
  code: { fontFamily: fonts.black, fontSize: fontSize.title + 1, color: colors.primaryDark, letterSpacing: 3 },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md - 2,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  shareText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption + 1, color: colors.white },

  membersRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.md, gap: spacing.sm },
  membersIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  membersText: { flex: 1, fontFamily: fonts.bold, fontSize: fontSize.body, color: colors.text },
  membersLink: { fontFamily: fonts.extrabold, fontSize: fontSize.caption + 1, color: colors.primary },
});