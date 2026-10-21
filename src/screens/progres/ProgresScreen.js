// Progres — Tabel 2.1 no. 14 — tab "Progres" siswa: materi selesai, nilai, kehadiran,
// dan materi yang perlu diperkuat.
// Pemilik: PJ-1 (Annisa).
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Card, EmptyState, InfoBox, LoadingView } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { ATTENDANCE_STATUSES } from '../../services/administrasi';
import { getStudentOverview, KKM_PERCENT } from '../../services/progres';
import { colors, fontSize, radius, spacing } from '../../theme';

function ProgressBar({ percent }) {
  return (
    <View style={styles.barTrack}>
      <View style={[styles.barFill, { width: `${Math.min(100, Math.max(0, percent ?? 0))}%` }]} />
    </View>
  );
}

function SectionTitle({ children }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

// Kelompokkan materi per kelas → [{ class, total, completed }]
function groupMaterialsByClass(items) {
  const groups = new Map();
  for (const item of items) {
    const key = item.class?.id ?? item.class_id;
    const group = groups.get(key) ?? { class: item.class, total: 0, completed: 0 };
    group.total += 1;
    if (item.is_completed) group.completed += 1;
    groups.set(key, group);
  }
  return [...groups.values()];
}

export default function ProgresScreen({ navigation }) {
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setOverview(await getStudentOverview());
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

  if (!overview && !error) return <LoadingView />;

  if (!overview) {
    return (
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
      >
        <EmptyState title="Gagal memuat progres" message={error} />
      </ScrollView>
    );
  }

  const { materials, graded, averageScore, attendance, weakMaterials, assignments } = overview;
  const statusCounts = {
    belum: assignments.filter((item) => item.status === 'belum').length,
    menunggu: assignments.filter((item) => item.status === 'menunggu').length,
    dinilai: graded.length,
  };
  const classGroups = groupMaterialsByClass(materials.items);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
    >
      <Text style={styles.title}>Progres Belajar</Text>
      <Text style={styles.subtitle}>Pantau materi, nilai, dan kehadiranmu di semua kelas.</Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {/* Materi */}
      <Card>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Materi selesai</Text>
          <Text style={styles.bigNumber}>{materials.percent ?? 0}%</Text>
        </View>
        <ProgressBar percent={materials.percent} />
        <Text style={styles.meta}>
          {materials.completed} dari {materials.total} materi sudah ditandai selesai
        </Text>
        {classGroups.length > 1
          ? classGroups.map((group) => (
              <View key={group.class?.id ?? group.class?.name} style={styles.classRow}>
                <Text style={styles.classRowLabel} numberOfLines={1}>
                  {group.class?.subject ?? 'Kelas'}
                </Text>
                <Text style={styles.classRowValue}>
                  {group.completed}/{group.total}
                </Text>
              </View>
            ))
          : null}
      </Card>

      {/* Nilai & tugas */}
      <Card>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Rata-rata nilai</Text>
          <Text style={styles.bigNumber}>{averageScore ?? '-'}</Text>
        </View>
        <View style={styles.pills}>
          <View style={[styles.pill, styles.pillNeutral]}>
            <Text style={styles.pillText}>Belum dikumpulkan: {statusCounts.belum}</Text>
          </View>
          <View style={[styles.pill, styles.pillCream]}>
            <Text style={styles.pillText}>Menunggu nilai: {statusCounts.menunggu}</Text>
          </View>
          <View style={[styles.pill, styles.pillMint]}>
            <Text style={styles.pillText}>Dinilai: {statusCounts.dinilai}</Text>
          </View>
        </View>
      </Card>

      {/* Kehadiran */}
      <Card>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Kehadiran</Text>
          <Text style={styles.bigNumber}>{attendance.percent === null ? '-' : `${attendance.percent}%`}</Text>
        </View>
        <View style={styles.attendanceRow}>
          {ATTENDANCE_STATUSES.map((status) => (
            <View key={status.value} style={styles.attendanceItem}>
              <Text style={styles.attendanceCount}>{attendance[status.value]}</Text>
              <Text style={styles.meta}>{status.label}</Text>
            </View>
          ))}
        </View>
      </Card>

      {/* Materi yang perlu diperkuat */}
      <SectionTitle>Materi yang perlu diperkuat</SectionTitle>
      {weakMaterials.length ? (
        <>
          <Text style={styles.sectionHint}>Dari tugas yang nilainya di bawah {KKM_PERCENT}.</Text>
          {weakMaterials.map(({ material, assignments: items }) => (
            <Card
              key={material.id}
              style={styles.weakCard}
              onPress={() => navigation.navigate(ROUTES.DETAIL_MATERI, { materialId: material.id })}
            >
              <Text style={styles.cardTitle}>{material.title}</Text>
              <Text style={styles.meta}>{material.class?.subject}</Text>
              {items.map((item) => (
                <Text key={item.id} style={styles.weakItem}>
                  • {item.title}: nilai {item.percent}
                </Text>
              ))}
              <Text style={styles.link}>Pelajari lagi ›</Text>
            </Card>
          ))}
        </>
      ) : (
        <InfoBox
          tone="mint"
          title={graded.length ? 'Semua nilai sudah di atas KKM 👍' : 'Belum ada nilai'}
          message={
            graded.length
              ? 'Pertahankan! Materi yang perlu diperkuat akan muncul di sini jika ada nilai di bawah KKM.'
              : 'Materi yang perlu diperkuat akan muncul setelah tugasmu dinilai guru.'
          }
          style={styles.gap}
        />
      )}

      {/* Riwayat nilai */}
      <SectionTitle>Riwayat nilai</SectionTitle>
      {graded.length ? (
        graded.map((item) => {
          const passed = item.percent >= KKM_PERCENT;
          return (
            <Card
              key={item.id}
              style={styles.gradeCard}
              onPress={() =>
                navigation.navigate(ROUTES.DETAIL_NILAI_TUGAS, {
                  assignmentId: item.id,
                  submissionId: item.submission.id,
                })
              }
            >
              <View style={styles.gradeInfo}>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {item.class?.subject} · {item.type === 'latihan' ? 'Latihan' : 'Tugas'}
                  {item.late ? ' · terlambat' : ''}
                </Text>
                {item.submission.feedback ? (
                  <Text style={styles.feedback} numberOfLines={2}>
                    “{item.submission.feedback}”
                  </Text>
                ) : null}
              </View>
              <View style={[styles.scoreBadge, passed ? styles.scorePass : styles.scoreLow]}>
                <Text style={[styles.scoreText, !passed && styles.scoreTextLow]}>{item.percent}</Text>
              </View>
            </Card>
          );
        })
      ) : (
        <Text style={styles.emptyText}>Belum ada tugas yang dinilai.</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: spacing.lg, backgroundColor: colors.background },
  title: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs, marginBottom: spacing.lg },
  error: { color: colors.danger, fontSize: fontSize.caption, marginBottom: spacing.md },
  gap: { marginBottom: spacing.md },

  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  cardTitle: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  bigNumber: { fontSize: fontSize.heading, fontWeight: '700', color: colors.primaryDark },
  meta: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: spacing.xs },

  barTrack: { height: 8, borderRadius: radius.pill, backgroundColor: colors.surface, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.primary },
  classRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  classRowLabel: { flex: 1, fontSize: fontSize.caption, color: colors.text },
  classRowValue: { fontSize: fontSize.caption, fontWeight: '700', color: colors.text },

  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  pill: { paddingVertical: 2, paddingHorizontal: spacing.sm, borderRadius: radius.pill, borderWidth: 1 },
  pillNeutral: { backgroundColor: colors.surface, borderColor: colors.border },
  pillCream: { backgroundColor: colors.cream, borderColor: colors.creamBorder },
  pillMint: { backgroundColor: colors.mint, borderColor: colors.mintBorder },
  pillText: { fontSize: fontSize.caption, fontWeight: '600', color: colors.text },

  attendanceRow: { flexDirection: 'row', justifyContent: 'space-between' },
  attendanceItem: { flex: 1, alignItems: 'center' },
  attendanceCount: { fontSize: fontSize.title, fontWeight: '700', color: colors.text },

  sectionTitle: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.text, marginTop: spacing.md, marginBottom: spacing.xs },
  sectionHint: { fontSize: fontSize.caption, color: colors.textMuted, marginBottom: spacing.sm },
  emptyText: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs },

  weakCard: { backgroundColor: colors.cream, borderColor: colors.creamBorder },
  weakItem: { fontSize: fontSize.caption, color: colors.text, marginTop: spacing.xs },
  link: { fontSize: fontSize.caption, fontWeight: '700', color: colors.primaryDark, marginTop: spacing.sm },

  gradeCard: { flexDirection: 'row', alignItems: 'center' },
  gradeInfo: { flex: 1, marginRight: spacing.sm },
  feedback: { fontSize: fontSize.caption, color: colors.text, fontStyle: 'italic', marginTop: spacing.xs },
  scoreBadge: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  scorePass: { backgroundColor: colors.mint, borderColor: colors.mintBorder },
  scoreLow: { backgroundColor: colors.background, borderColor: colors.danger },
  scoreText: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.successDark },
  scoreTextLow: { color: colors.danger },
});