// Tugas (tab guru) — daftar tugas & latihan per kelas, ringkasan pengumpulan, dan buat tugas baru.
// Pemilik: PJ-2.
import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Badge, Button, EmptyState, LoadingView, Screen, SelectInput } from '../../components';
import useTeachingClass from '../../hooks/useTeachingClass';
import { ROUTES } from '../../navigation/routes';
import { getClassAssignmentsSummary, isPastDeadline } from '../../services/tugas';
import { colors, fontSize, radius, spacing } from '../../theme';
import { formatShortDateTime } from './TugasParts';

export default function PilihTugasPenilaianScreen({ navigation }) {
  const { classes, classId, kelas, loading: loadingClasses, error: classError, reload, selectProps } = useTeachingClass();
  const [data, setData] = useState(null); // { classId, memberCount, assignments }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!classId) return;
    setError(null);
    try {
      setData({ classId, ...(await getClassAssignmentsSummary(classId)) });
    } catch (e) {
      setError(e.message);
    }
  }, [classId]);

  useEffect(() => {
    load();
  }, [load, classes]);

  async function handleRefresh() {
    setRefreshing(true);
    await reload();
    await load();
    setRefreshing(false);
  }

  if (loadingClasses) return <LoadingView />;

  if (!classes.length) {
    return (
      <Screen edges={[]}>
        {classError ? <Text style={styles.error}>{classError}</Text> : null}
        <EmptyState title="Belum ada kelas" message="Buat kelas dulu sebelum memberi tugas." />
        <Button title="Buat Kelas" onPress={() => navigation.navigate(ROUTES.BUAT_KELAS)} />
      </Screen>
    );
  }

  const ready = data && data.classId === classId;
  const toGrade = ready ? data.assignments.reduce((sum, item) => sum + item.toGradeCount, 0) : 0;

  return (
    <Screen edges={[]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <SelectInput {...selectProps} />
      <Button title="+ Buat Tugas / Latihan" onPress={() => navigation.navigate(ROUTES.BUAT_TUGAS, { classId })} style={styles.add} />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {!ready ? (
        <LoadingView />
      ) : data.assignments.length === 0 ? (
        <EmptyState title="Belum ada tugas" message={`Buat tugas atau latihan pertama untuk ${kelas?.name}.`} />
      ) : (
        <>
          <View style={styles.stats}>
            <View style={[styles.stat, styles.statCream]}>
              <Text style={styles.statLabel}>Perlu dinilai</Text>
              <Text style={styles.statValue}>{toGrade}</Text>
            </View>
            <View style={[styles.stat, styles.statLavender]}>
              <Text style={styles.statLabel}>Tugas & latihan</Text>
              <Text style={styles.statValue}>{data.assignments.length}</Text>
            </View>
          </View>

          {data.assignments.map((item) => {
            const isLatihan = item.type === 'latihan';
            return (
              <Pressable
                key={item.id}
                onPress={() => navigation.navigate(ROUTES.DAFTAR_PENGUMPULAN, { assignmentId: item.id })}
                accessibilityRole="button"
                style={({ pressed }) => [styles.card, item.toGradeCount > 0 && styles.cardAccent, pressed && styles.pressed]}
              >
                <View style={styles.cardTop}>
                  <Text style={styles.cardTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  {item.toGradeCount > 0 ? (
                    <Badge label={`${item.toGradeCount} perlu dinilai`} tone="cream" />
                  ) : (
                    <Badge label={isLatihan ? 'Latihan' : 'Tugas'} tone="lavender" />
                  )}
                </View>
                <Text style={styles.meta} numberOfLines={1}>
                  {[
                    item.deadline
                      ? `${isPastDeadline(item) ? 'Lewat tenggat' : 'Tenggat'} ${formatShortDateTime(item.deadline)}`
                      : 'Tanpa tenggat',
                    item.material?.title,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
                <Text style={styles.meta}>
                  {item.submittedCount}/{data.memberCount} siswa mengumpulkan
                  {isLatihan ? ` · ${item.questionCount} soal` : ''}
                </Text>
              </Pressable>
            );
          })}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  add: { marginBottom: spacing.lg },
  error: { color: colors.danger, fontSize: fontSize.caption, marginBottom: spacing.md },
  stats: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  stat: { flex: 1, borderRadius: radius.lg, borderWidth: 1, padding: spacing.md },
  statCream: { backgroundColor: colors.cream, borderColor: colors.creamBorder },
  statLavender: { backgroundColor: colors.primarySoft, borderColor: colors.lavenderBorder },
  statLabel: { fontSize: fontSize.caption, fontWeight: '600', color: colors.primaryDark },
  statValue: { fontSize: fontSize.heading + 4, fontWeight: '700', color: colors.text, marginTop: spacing.xs },
  card: {
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    borderLeftWidth: 3,
    borderLeftColor: colors.lavenderBorder,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm + 2,
    backgroundColor: colors.background,
  },
  cardAccent: { borderLeftColor: colors.warning },
  pressed: { opacity: 0.7 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, marginBottom: spacing.xs },
  cardTitle: { flex: 1, fontSize: fontSize.body + 1, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
});
