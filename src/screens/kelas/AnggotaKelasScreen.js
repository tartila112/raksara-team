// Anggota Kelas — Guru melihat daftar siswa di satu kelas, mencari, dan mengeluarkan siswa.
// Pemilik: PJ-1 (Annisa).
// Dibuka dari Kelola Kelas: navigation.navigate(ROUTES.ANGGOTA_KELAS, { classId, className, classCode })
import { useCallback, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { AppTextInput, Card, EmptyState, InfoBox, LoadingView } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { getClassMembers, removeClassMember } from '../../services/kelas';
import { colors, fontSize, radius, spacing } from '../../theme';

function formatJoinedDate(isoString) {
  return new Date(isoString).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Inisial untuk lingkaran avatar: 'Siti Nurhaliza' → 'SN'
function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}

export default function AnggotaKelasScreen({ navigation, route }) {
  const { classId, className, classCode } = route.params ?? {};

  const [members, setMembers] = useState(null); // null = sedang dimuat
  const [search, setSearch] = useState('');
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setMembers(await getClassMembers(classId));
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
      <View style={styles.content}>
        <EmptyState title="Kelas tidak ditemukan" message="Buka layar ini dari tab Kelas." />
      </View>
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
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
    >
      <Text style={styles.title}>{className ?? 'Anggota Kelas'}</Text>
      <Text style={styles.subtitle}>{all.length} siswa terdaftar</Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {all.length === 0 && !error ? (
        <>
          <EmptyState title="Belum ada siswa" message="Siswa muncul di sini setelah bergabung dengan kode kelas." />
          {classCode ? (
            <Pressable onPress={shareCode} accessibilityRole="button">
              <InfoBox
                tone="lavender"
                title={`Kode kelas: ${classCode}`}
                message="Tekan di sini untuk membagikan kode ke siswa."
              />
            </Pressable>
          ) : null}
        </>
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
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials(student.full_name)}</Text>
            </View>
            <View style={styles.infoText}>
              <Text style={styles.name} numberOfLines={1}>
                {student.full_name}
              </Text>
              <Text style={styles.meta} numberOfLines={1}>
                {[student.nis ? `NIS ${student.nis}` : null, student.class_name].filter(Boolean).join(' · ') || '-'}
              </Text>
              <Text style={styles.meta}>Bergabung {formatJoinedDate(joinedAt)}</Text>
            </View>
          </Pressable>
          <Pressable onPress={() => handleRemove(student)} hitSlop={8} accessibilityRole="button">
            <Text style={styles.removeText}>Keluarkan</Text>
          </Pressable>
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

  card: { flexDirection: 'row', alignItems: 'center' },
  info: { flex: 1, flexDirection: 'row', alignItems: 'center', marginRight: spacing.sm },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    backgroundColor: colors.lavender,
  },
  avatarText: { fontSize: fontSize.body, fontWeight: '700', color: colors.primaryDark },
  infoText: { flex: 1 },
  name: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
  removeText: { fontSize: fontSize.caption, fontWeight: '700', color: colors.danger },
});