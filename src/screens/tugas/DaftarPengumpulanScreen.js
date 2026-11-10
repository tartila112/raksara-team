// Daftar Pengumpulan — status pengumpulan semua siswa untuk satu tugas, dan aksi kelola tugas.
// Pemilik: PJ-2.
// route.params: { assignmentId }
import { useCallback, useState } from 'react';
import { Alert, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, ChoiceChips, EmptyState, LoadingView, Screen } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { deleteAssignment, getAssignmentDetail, getSubmissionList } from '../../services/tugas';
import { colors, fontSize, radius, spacing } from '../../theme';
import { AssignmentHeaderCard, InfoPills, formatScore, formatShortDateTime, tugasStyles } from './TugasParts';

const FILTERS = [
  { value: 'semua', label: 'Semua' },
  { value: 'menunggu', label: 'Perlu dinilai' },
  { value: 'dinilai', label: 'Sudah dinilai' },
  { value: 'belum', label: 'Belum' },
];

const ROW_BADGE = {
  belum: { label: 'Belum mengumpulkan', tone: 'neutral' },
  menunggu: { label: 'Perlu dinilai', tone: 'cream' },
  dinilai: { label: 'Sudah dinilai', tone: 'mint' },
};

export default function DaftarPengumpulanScreen({ navigation, route }) {
  const { assignmentId } = route.params ?? {};
  const [data, setData] = useState(null); // { detail, rows }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('semua');

  const load = useCallback(async () => {
    setError(null);
    try {
      const detail = await getAssignmentDetail(assignmentId);
      const rows = await getSubmissionList(detail.assignment);
      setData({ detail, rows });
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
        <Text style={tugasStyles.error}>{error}</Text>
        <Button title="Coba lagi" variant="outline" onPress={load} />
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
          { label: assignment.deadline ? `Tenggat · ${formatShortDateTime(assignment.deadline)}` : 'Tanpa tenggat', tone: 'sky' },
          { label: `${submitted}/${rows.length} mengumpulkan`, tone: 'lavender' },
        ]}
      />

      <View style={styles.actions}>
        <Button
          title="Ubah"
          variant="secondary"
          onPress={() => navigation.navigate(ROUTES.BUAT_TUGAS, { assignmentId })}
          style={styles.action}
        />
        {isLatihan ? (
          <Button
            title="Kelola Soal"
            variant="secondary"
            onPress={() => navigation.navigate(ROUTES.TAMBAH_SOAL, { assignmentId })}
            style={styles.action}
          />
        ) : null}
        <Button title="Hapus" variant="outline" onPress={confirmDelete} style={styles.action} />
      </View>

      {error ? <Text style={tugasStyles.error}>{error}</Text> : null}

      <View style={styles.stats}>
        <View style={[styles.stat, styles.statCream]}>
          <Text style={styles.statValue}>{count('menunggu')}</Text>
          <Text style={styles.statLabel}>Perlu dinilai</Text>
        </View>
        <View style={[styles.stat, styles.statMint]}>
          <Text style={styles.statValue}>{count('dinilai')}</Text>
          <Text style={styles.statLabel}>Sudah dinilai</Text>
        </View>
        <View style={[styles.stat, styles.statNeutral]}>
          <Text style={styles.statValue}>{count('belum')}</Text>
          <Text style={styles.statLabel}>Belum</Text>
        </View>
      </View>

      <ChoiceChips options={FILTERS} value={filter} onChange={setFilter} />

      {rows.length === 0 ? (
        <EmptyState title="Belum ada siswa" message="Bagikan kode kelas agar siswa bergabung." />
      ) : visible.length === 0 ? (
        <EmptyState title="Tidak ada data" message="Tidak ada siswa dengan status ini." />
      ) : (
        visible.map(({ student, submission, status, late }) => {
          const badge = ROW_BADGE[status];
          return (
            <Pressable
              key={student.id}
              disabled={!submission}
              onPress={() => navigation.navigate(ROUTES.DETAIL_PENILAIAN, { submissionId: submission.id })}
              accessibilityRole="button"
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <View style={styles.rowText}>
                <Text style={styles.name} numberOfLines={1}>
                  {student.full_name}
                </Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {[
                    student.nis && `NIS ${student.nis}`,
                    submission && `Dikumpulkan ${formatShortDateTime(submission.submitted_at)}`,
                    late && 'terlambat',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
              {status === 'dinilai' ? (
                <Text style={styles.score}>{formatScore(submission.score)}</Text>
              ) : (
                <Badge label={badge.label} tone={late && status !== 'belum' ? 'rose' : badge.tone} />
              )}
              {submission ? <Ionicons name="chevron-forward" size={16} color={colors.textMuted} style={styles.chevron} /> : null}
            </Pressable>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  action: { flex: 1, paddingHorizontal: spacing.sm },
  stats: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  stat: { flex: 1, borderRadius: radius.md, borderWidth: 1, padding: spacing.sm + 2, alignItems: 'center' },
  statCream: { backgroundColor: colors.cream, borderColor: colors.creamBorder },
  statMint: { backgroundColor: colors.mint, borderColor: colors.mintBorder },
  statNeutral: { backgroundColor: colors.surface, borderColor: colors.border },
  statValue: { fontSize: fontSize.title, fontWeight: '700', color: colors.text },
  statLabel: { fontSize: fontSize.caption - 1, color: colors.textMuted, marginTop: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pressed: { opacity: 0.6 },
  rowText: { flex: 1, paddingRight: spacing.sm },
  name: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.caption - 1, color: colors.textMuted, marginTop: 2 },
  score: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.successDark },
  chevron: { marginLeft: spacing.xs },
});
