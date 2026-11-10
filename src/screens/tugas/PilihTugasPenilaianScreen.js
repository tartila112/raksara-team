// Tugas (tab guru) — daftar tugas & latihan per kelas, ringkasan pengumpulan, dan buat tugas baru.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, Card, ClassPicker, EmptyState, InfoBox, LoadingView, ProgressBar, Screen, StatTile } from '../../components';
import useTeachingClass from '../../hooks/useTeachingClass';
import { ROUTES } from '../../navigation/routes';
import { getClassAssignmentsSummary, isPastDeadline } from '../../services/tugas';
import { colors, fonts, fontSize, spacing } from '../../theme';
import { toneFor } from '../../theme/tones';
import { formatShortDateTime } from './TugasParts';

async function fetchSummary(classId) {
  return { classId, ...(await getClassAssignmentsSummary(classId)) };
}

function AssignmentCard({ item, memberCount, subject, onPress }) {
  const isLatihan = item.type === 'latihan';
  const tone = toneFor(subject);
  const late = item.deadline && isPastDeadline(item);
  return (
    <Card onPress={onPress}>
      <View style={styles.cardTop}>
        <View style={[styles.cardIcon, { backgroundColor: tone.bg }]}>
          <Ionicons name={isLatihan ? 'list' : 'document-text'} size={20} color={tone.ink} />
        </View>
        <View style={styles.cardText}>
          <Text style={styles.eyebrow}>{isLatihan ? `Latihan · ${item.questionCount} soal` : 'Tugas berkas'}</Text>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {item.title}
          </Text>
          {item.toGradeCount > 0 ? (
            <Badge label={`${item.toGradeCount} perlu dinilai`} tone="cream" icon="alert-circle" style={styles.badge} />
          ) : null}
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </View>

      <View style={styles.metaRow}>
        <Ionicons name="calendar-outline" size={13} color={late ? colors.danger : colors.textMuted} />
        <Text style={[styles.meta, late && styles.metaLate]} numberOfLines={1}>
          {item.deadline ? `${late ? 'Lewat tenggat' : 'Tenggat'} ${formatShortDateTime(item.deadline)}` : 'Tanpa tenggat'}
        </Text>
      </View>
      {item.material?.title ? (
        <View style={styles.metaRow}>
          <Ionicons name="book-outline" size={13} color={colors.textMuted} />
          <Text style={styles.meta} numberOfLines={1}>
            {item.material.title}
          </Text>
        </View>
      ) : null}

      <View style={styles.progressRow}>
        <ProgressBar value={memberCount ? item.submittedCount / memberCount : 0} height={6} style={styles.progress} />
        <Text style={styles.progressText}>
          {item.submittedCount}/{memberCount} mengumpulkan
        </Text>
      </View>
    </Card>
  );
}

export default function PilihTugasPenilaianScreen({ navigation }) {
  const { classes, classId, setClassId, kelas, loading: loadingClasses, error: classError, reload } = useTeachingClass();
  const [data, setData] = useState(null); // { classId, memberCount, assignments }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Muat saat kelas berganti atau daftar kelas dimuat ulang (setiap layar mendapat fokus).
  // setState hanya di dalam .then supaya tidak memicu render berantai.
  useEffect(() => {
    if (!classId) return undefined;
    let active = true;
    fetchSummary(classId)
      .then((result) => {
        if (!active) return;
        setData(result);
        setError(null);
      })
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [classId, classes]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await reload();
    if (classId) {
      try {
        setData(await fetchSummary(classId));
        setError(null);
      } catch (e) {
        setError(e.message);
      }
    }
    setRefreshing(false);
  }, [reload, classId]);

  if (loadingClasses) return <LoadingView />;

  if (!classes.length) {
    return (
      <Screen edges={[]}>
        {classError ? <InfoBox tone="rose" message={classError} style={styles.gap} /> : null}
        <EmptyState title="Belum ada kelas" message="Buat kelas dulu sebelum memberi tugas." />
        <Button title="Buat Kelas" icon="add" onPress={() => navigation.navigate(ROUTES.BUAT_KELAS)} />
      </Screen>
    );
  }

  const ready = data && data.classId === classId;
  const toGrade = ready ? data.assignments.reduce((sum, item) => sum + item.toGradeCount, 0) : 0;

  return (
    <Screen edges={[]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <ClassPicker classes={classes} classId={classId} onChange={setClassId} />
      <Button
        title="Buat Tugas / Latihan"
        icon="add"
        onPress={() => navigation.navigate(ROUTES.BUAT_TUGAS, { classId })}
        style={styles.add}
      />

      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      {!ready ? (
        <LoadingView />
      ) : data.assignments.length === 0 ? (
        <EmptyState title="Belum ada tugas" message={`Buat tugas atau latihan pertama untuk ${kelas?.name}.`} />
      ) : (
        <>
          <View style={styles.stats}>
            <StatTile icon="alert-circle" value={toGrade} label="Perlu dinilai" tone="cream" />
            <StatTile icon="documents" value={data.assignments.length} label="Tugas & latihan" tone="lavender" />
            <StatTile icon="people" value={data.memberCount} label="Siswa" tone="sky" />
          </View>

          {data.assignments.map((item) => (
            <AssignmentCard
              key={item.id}
              item={item}
              memberCount={data.memberCount}
              subject={kelas?.subject}
              onPress={() => navigation.navigate(ROUTES.DAFTAR_PENGUMPULAN, { assignmentId: item.id })}
            />
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },
  add: { marginBottom: spacing.lg },
  stats: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },

  cardTop: { flexDirection: 'row', alignItems: 'center' },
  cardIcon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  cardText: { flex: 1, paddingRight: spacing.sm },
  eyebrow: { fontFamily: fonts.bold, fontSize: fontSize.caption - 1, color: colors.primary },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.body + 1, color: colors.text, marginTop: 1 },
  badge: { alignSelf: 'flex-start', marginTop: spacing.xs + 2 },

  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: spacing.sm },
  meta: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted },
  metaLate: { color: colors.danger },

  progressRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  progress: { flex: 1 },
  progressText: { fontFamily: fonts.bold, fontSize: fontSize.caption, color: colors.textMuted },
});