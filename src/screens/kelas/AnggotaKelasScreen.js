// Anggota Kelas — guru melihat, mencari, dan mengeluarkan siswa dari satu kelas.
// Pemilik: PJ-1 (Annisa).
// Dibuka dari Kelola Kelas: navigation.navigate(ROUTES.ANGGOTA_KELAS, { classId, className, classCode })
import { useCallback, useState } from 'react';
import { Alert, Pressable, RefreshControl, Share, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { AppTextInput, Avatar, Card, EmptyState, InfoBox, LoadingView, Screen } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { getClassMembers, removeClassMember } from '../../services/kelas';
import { colors, fonts, fontSize, gradients, radius, shadow, spacing } from '../../theme';

function formatJoinedDate(isoString) {
  return new Date(isoString).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function AnggotaKelasScreen({ navigation, route }) {
  const { classId, className, classCode } = route.params ?? {};

  const [members, setMembers] = useState(null); // null = sedang dimuat
  const [search, setSearch] = useState('');
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setMembers(await getClassMembers(classId));
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, [classId]);

  useFocusEffect(
    useCallback(() => {
      if (classId) load();
    }, [classId, load])
  );

  async function handleRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function shareCode() {
    try {
      await Share.share({ message: `Gabung ke kelas ${className} di RAKSARA dengan kode: ${classCode}` });
    } catch (e) {
      setError(e.message);
    }
  }

  function handleRemove(student) {
    Alert.alert(
      'Keluarkan siswa?',
      `${student.full_name} akan dikeluarkan dari ${className}. Catatan presensi dan nilainya tetap tersimpan, dan ia bisa bergabung lagi dengan kode kelas.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Keluarkan',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeClassMember(classId, student.id);
              await load();
            } catch (e) {
              setError(e.message);
            }
          },
        },
      ]
    );
  }

  if (!classId) {
    return (
      <Screen edges={['bottom']}>
        <EmptyState title="Kelas tidak ditemukan" message="Buka layar ini dari tab Kelas." />
      </Screen>
    );
  }

  if (members === null && !error) return <LoadingView />;

  const all = members ?? [];
  const keyword = search.trim().toLowerCase();
  const items = keyword
    ? all.filter(
        ({ student }) => student.full_name.toLowerCase().includes(keyword) || (student.nis ?? '').includes(keyword)
      )
    : all;

  return (
    <Screen edges={['bottom']} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View style={styles.heroText}>
          <Text style={styles.heroTitle} numberOfLines={1}>
            {className ?? 'Anggota Kelas'}
          </Text>
          <Text style={styles.heroSub}>{all.length} siswa terdaftar</Text>
        </View>
        {classCode ? (
          <Pressable
            onPress={shareCode}
            style={({ pressed }) => [styles.codePill, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Bagikan kode kelas"
          >
            <Text style={styles.codeText}>{classCode}</Text>
            <Ionicons name="share-social" size={14} color={colors.primaryDark} />
          </Pressable>
        ) : null}
      </LinearGradient>

      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      {all.length === 0 && !error ? (
        <EmptyState title="Belum ada siswa" message="Siswa muncul di sini setelah bergabung dengan kode kelas. Tekan kode di atas untuk membagikannya." />
      ) : null}

      {all.length > 0 ? (
        <AppTextInput
          icon="search-outline"
          placeholder="Cari nama atau NIS"
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
        />
      ) : null}

      {all.length > 0 && items.length === 0 ? (
        <EmptyState title="Tidak ditemukan" message={`Tidak ada siswa dengan nama atau NIS “${search.trim()}”.`} />
      ) : null}

      {items.map(({ id, joined_at: joinedAt, student }) => (
        <Card key={id} style={styles.card}>
          <Pressable
            style={styles.info}
            onPress={() =>
              navigation.navigate(ROUTES.DETAIL_PRESENSI_SISWA, {
                classId,
                studentId: student.id,
                studentName: student.full_name,
              })
            }
            accessibilityRole="button"
            accessibilityHint="Membuka riwayat presensi siswa"
          >
            <Avatar name={student.full_name} size={42} />
            <View style={styles.infoText}>
              <Text style={styles.name} numberOfLines={1}>
                {student.full_name}
              </Text>
              <Text style={styles.meta} numberOfLines={1}>
                {[student.nis ? `NIS ${student.nis}` : null, student.class_name].filter(Boolean).join(' · ') || '-'}
              </Text>
              <Text style={styles.metaSmall}>Bergabung {formatJoinedDate(joinedAt)}</Text>
            </View>
          </Pressable>
          <Pressable
            onPress={() => handleRemove(student)}
            hitSlop={8}
            style={styles.removeButton}
            accessibilityRole="button"
            accessibilityLabel={`Keluarkan ${student.full_name}`}
          >
            <Ionicons name="person-remove-outline" size={16} color={colors.danger} />
          </Pressable>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },
  pressed: { opacity: 0.8 },

  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow.strong,
  },
  heroText: { flex: 1, marginRight: spacing.sm },
  heroTitle: { fontFamily: fonts.black, fontSize: fontSize.title + 1, color: colors.white },
  heroSub: { fontFamily: fonts.semibold, fontSize: fontSize.caption + 1, color: 'rgba(255,255,255,0.9)', marginTop: 2 },
  codePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md - 2,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
  },
  codeText: { fontFamily: fonts.black, fontSize: fontSize.body, color: colors.primaryDark, letterSpacing: 1.5 },

  card: { flexDirection: 'row', alignItems: 'center', padding: spacing.md - 2, marginBottom: spacing.sm + 2 },
  info: { flex: 1, flexDirection: 'row', alignItems: 'center', marginRight: spacing.sm },
  infoText: { flex: 1, marginLeft: spacing.md },
  name: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
  metaSmall: { fontFamily: fonts.regular, fontSize: fontSize.caption - 1, color: colors.textMuted, marginTop: 1 },
  removeButton: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.rose,
    alignItems: 'center',
    justifyContent: 'center',
  },
});