// Daftar Pengumpulan — status pengumpulan semua siswa untuk satu tugas, dan aksi kelola tugas.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// route.params: { assignmentId }
import { useCallback, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, Badge, Button, Card, EmptyState, InfoBox, LoadingView, Screen, StatTile } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { deleteAssignment, getAssignmentDetail, getSubmissionList } from '../../services/tugas';
import { colors, fonts, fontSize, gradients, radius, spacing } from '../../theme';
import { AssignmentHeaderCard, InfoPills, formatScore, formatShortDateTime } from './TugasParts';

const FILTERS = [
  { value: 'semua', label: 'Semua' },
  { value: 'menunggu', label: 'Perlu dinilai' },
  { value: 'dinilai', label: 'Sudah dinilai' },
  { value: 'belum', label: 'Belum' },
];

const ROW_BADGE = {
  belum: { label: 'Belum', tone: 'neutral' },
  menunggu: { label: 'Perlu dinilai', tone: 'cream' },
};

function ActionPill({ icon, label, onPress, danger }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.action, danger && styles.actionDanger, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={16} color={danger ? colors.danger : colors.primaryDark} />
      <Text style={[styles.actionText, danger && styles.actionTextDanger]}>{label}</Text>
    </Pressable>
  );
}

function StudentRow({ row, onPress }) {
  const { student, submission, status, late } = row;
  const badge = ROW_BADGE[status];
  return (
    <Card onPress={submission ? onPress : undefined} style={styles.row}>
      <Avatar name={student.full_name} size={42} />
      <View style={styles.rowText}>
        <Text style={styles.name} numberOfLines={1}>
          {student.full_name}
        </Text>
        <Text style={[styles.meta, late && styles.metaLate]} numberOfLines={1}>
          {submission
            ? `${formatShortDateTime(submission.submitted_at)}${late ? ' · terlambat' : ''}`
            : student.nis
              ? `NIS ${student.nis}`
              : 'Belum mengumpulkan'}
        </Text>
      </View>
      {status === 'dinilai' ? (
        <View style={styles.score}>
          <Text style={styles.scoreText}>{formatScore(submission.score)}</Text>
        </View>
      ) : (
        <Badge label={badge.label} tone={late && status !== 'belum' ? 'rose' : badge.tone} />
      )}
      {submission ? <Ionicons name="chevron-forward" size={16} color={colors.textMuted} style={styles.chevron} /> : null}
    </Card>
  );
}

export default function DaftarPengumpulanScreen({ navigation, route }) {
  const { assignmentId } = route.params ?? {};
  const [data, setData] = useState(null); // { detail, rows }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('semua');

  const load = useCallback(async () => {
    try {
      const detail = await getAssignmentDetail(assignmentId);
      const rows = await getSubmissionList(detail.assignment);
      setData({ detail, rows });
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, [assignmentId]);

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

  function confirmDelete() {
    Alert.alert('Hapus tugas?', 'Tugas, soal, dan semua pengumpulan serta nilai siswa untuk tugas ini akan terhapus.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteAssignment(assignmentId);
            navigation.goBack();
          } catch (e) {
            setError(e.message);
          }
        },
      },
    ]);
  }

  if (!data && !error) return <LoadingView />;

  if (!data) {
    return (
      <Screen edges={['bottom']}>
        <EmptyState title="Pengumpulan gagal dimuat" message={error} mood="sad" />
        <Button title="Coba lagi" variant="secondary" onPress={load} />
      </Screen>
    );
  }

  const { detail, rows } = data;
  const { assignment } = detail;
  const isLatihan = assignment.type === 'latihan';
  const count = (status) => rows.filter((row) => row.status === status).length;
  const submitted = rows.length - count('belum');
  const visible = filter === 'semua' ? rows : rows.filter((row) => row.status === filter);

  return (
    <Screen edges={['bottom']} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <AssignmentHeaderCard assignment={assignment} number={detail.number} />
      <InfoPills
        items={[
          {
            label: assignment.deadline ? formatShortDateTime(assignment.deadline) : 'Tanpa tenggat',
            tone: 'sky',
            icon: 'calendar-outline',
          },
          { label: `${submitted}/${rows.length} mengumpulkan`, tone: 'lavender', icon: 'people-outline' },
        ]}
      />

      <View style={styles.actions}>
        <ActionPill icon="create-outline" label="Ubah" onPress={() => navigation.navigate(ROUTES.BUAT_TUGAS, { assignmentId })} />
        {isLatihan ? (
          <ActionPill
            icon="list-outline"
            label="Kelola Soal"
            onPress={() => navigation.navigate(ROUTES.TAMBAH_SOAL, { assignmentId })}
          />
        ) : null}
        <ActionPill icon="trash-outline" label="Hapus" danger onPress={confirmDelete} />
      </View>

      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      <View style={styles.stats}>
        <StatTile icon="alert-circle" value={count('menunggu')} label="Perlu dinilai" tone="cream" />
        <StatTile icon="checkmark-done" value={count('dinilai')} label="Sudah dinilai" tone="mint" />
        <StatTile icon="hourglass" value={count('belum')} label="Belum" tone="peach" />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filters}>
        {FILTERS.map((option) => {
          const selected = filter === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => setFilter(option.value)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
            >
              {selected ? (
                <LinearGradient colors={gradients.violet} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.chip}>
                  <Text style={[styles.chipText, styles.chipTextActive]}>{option.label}</Text>
                </LinearGradient>
              ) : (
                <View style={[styles.chip, styles.chipIdle]}>
                  <Text style={styles.chipText}>{option.label}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>

      {rows.length === 0 ? (
        <EmptyState title="Belum ada siswa" message="Bagikan kode kelas agar siswa bergabung." />
      ) : visible.length === 0 ? (
        <EmptyState title="Tidak ada data" message="Tidak ada siswa dengan status ini." mood="happy" />
      ) : (
        visible.map((row) => (
          <StudentRow
            key={row.student.id}
            row={row}
            onPress={() => navigation.navigate(ROUTES.DETAIL_PENILAIAN, { submissionId: row.submission.id })}
          />
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },
  pressed: { opacity: 0.7 },

  actions: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  action: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.lavenderBorder,
  },
  actionDanger: { borderColor: colors.roseBorder, backgroundColor: colors.rose },
  actionText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption + 1, color: colors.primaryDark },
  actionTextDanger: { color: colors.danger },

  stats: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },

  filterScroll: { flexGrow: 0, marginHorizontal: -spacing.lg, marginBottom: spacing.md },
  filters: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  chip: { paddingVertical: spacing.xs + 3, paddingHorizontal: spacing.md, borderRadius: radius.pill },
  chipIdle: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.lavenderBorder },
  chipText: { fontFamily: fonts.bold, fontSize: fontSize.caption + 1, color: colors.text },
  chipTextActive: { color: colors.white },

  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm + 4, marginBottom: spacing.sm },
  rowText: { flex: 1, marginLeft: spacing.md, paddingRight: spacing.sm },
  name: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text },
  meta: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
  metaLate: { color: colors.danger },
  score: {
    minWidth: 44,
    height: 36,
    paddingHorizontal: spacing.sm,
    borderRadius: 12,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreText: { fontFamily: fonts.black, fontSize: fontSize.body + 1, color: colors.successDark },
  chevron: { marginLeft: spacing.xs },
});