// Progres — Tabel 2.1 no. 14 — tab "Progres" siswa: materi selesai, nilai, kehadiran,
// dan materi yang perlu diperkuat.
// Pemilik: PJ-1 (Annisa).
import { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Card, EmptyState, InfoBox, LoadingView, Mascot, ProgressBar, ProgressRing, Screen, Sparkle, StatTile } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { ATTENDANCE_STATUSES } from '../../services/administrasi';
import { getStudentOverview, KKM_PERCENT } from '../../services/progres';
import { colors, fonts, fontSize, gradients, radius, shadow, spacing } from '../../theme';
import { ATTENDANCE_TONES, toneFor } from '../../theme/tones';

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

function SectionTitle({ icon, children }) {
  return (
    <View style={styles.sectionRow}>
      <View style={styles.sectionIcon}>
        <Ionicons name={icon} size={14} color={colors.primary} />
      </View>
      <Text style={styles.sectionTitle}>{children}</Text>
    </View>
  );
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
      <Screen edges={[]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
        <EmptyState title="Gagal memuat progres" message={error} mood="sad" />
      </Screen>
    );
  }

  const { materials, graded, averageScore, attendance, weakMaterials, assignments } = overview;
  const statusCounts = {
    belum: assignments.filter((item) => item.status === 'belum').length,
    menunggu: assignments.filter((item) => item.status === 'menunggu').length,
    dinilai: graded.length,
  };
  const classGroups = groupMaterialsByClass(materials.items);
  const percent = materials.percent ?? 0;

  return (
    <Screen edges={[]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View style={[styles.circle, styles.circleBig]} />
        <Sparkle size={14} color="#FFFFFF" twinkle style={styles.sparkle} />
        <View style={styles.ringWrap}>
          <ProgressRing value={percent / 100} size={92} stroke={10}>
            <Text style={styles.ringValue}>{percent}%</Text>
          </ProgressRing>
        </View>
        <View style={styles.heroText}>
          <Text style={styles.heroEyebrow}>MATERI SELESAI</Text>
          <Text style={styles.heroTitle}>
            {materials.completed} dari {materials.total} materi
          </Text>
          <Text style={styles.heroSub}>
            {percent >= 100 ? 'Semua materi sudah selesai. Keren!' : 'Terus lanjutkan, sedikit lagi!'}
          </Text>
        </View>
      </LinearGradient>

      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      <View style={styles.stats}>
        <StatTile icon="star" value={averageScore ?? '-'} label="Rata-rata nilai" tone="lavender" />
        <StatTile
          icon="calendar"
          value={attendance.percent === null ? '-' : `${attendance.percent}%`}
          label="Kehadiran"
          tone="mint"
        />
        <StatTile icon="time" value={statusCounts.menunggu} label="Menunggu nilai" tone="cream" />
      </View>

      {classGroups.length ? (
        <Card>
          <SectionTitle icon="book">Materi per kelas</SectionTitle>
          {classGroups.map((group) => {
            const tone = toneFor(group.class?.subject);
            return (
              <View key={group.class?.id ?? group.class?.name} style={styles.classRow}>
                <View style={[styles.classDot, { backgroundColor: tone.color }]} />
                <View style={styles.classText}>
                  <View style={styles.classTop}>
                    <Text style={styles.classLabel} numberOfLines={1}>
                      {group.class?.subject ?? 'Kelas'}
                    </Text>
                    <Text style={styles.classValue}>
                      {group.completed}/{group.total}
                    </Text>
                  </View>
                  <ProgressBar value={group.total ? group.completed / group.total : 0} height={6} />
                </View>
              </View>
            );
          })}
        </Card>
      ) : null}

      <Card>
        <SectionTitle icon="document-text">Status tugas</SectionTitle>
        <View style={styles.statusRow}>
          {[
            { key: 'belum', label: 'Belum dikumpulkan', icon: 'arrow-up', bg: colors.cream, fg: colors.creamText },
            { key: 'menunggu', label: 'Menunggu nilai', icon: 'time-outline', bg: colors.lavender, fg: colors.primaryDark },
            { key: 'dinilai', label: 'Sudah dinilai', icon: 'checkmark', bg: colors.mint, fg: colors.successDark },
          ].map((item) => (
            <View key={item.key} style={[styles.statusBox, { backgroundColor: item.bg }]}>
              <Ionicons name={item.icon} size={16} color={item.fg} />
              <Text style={[styles.statusValue, { color: item.fg }]}>{statusCounts[item.key]}</Text>
              <Text style={[styles.statusLabel, { color: item.fg }]}>{item.label}</Text>
            </View>
          ))}
        </View>
      </Card>

      <Card>
        <SectionTitle icon="calendar">Kehadiran</SectionTitle>
        <View style={styles.statusRow}>
          {ATTENDANCE_STATUSES.map((status) => {
            const tone = ATTENDANCE_TONES[status.value];
            return (
              <View key={status.value} style={[styles.statusBox, { backgroundColor: tone.bg }]}>
                <Text style={[styles.attendanceShort, { color: tone.ink }]}>{status.short}</Text>
                <Text style={[styles.statusValue, { color: tone.ink }]}>{attendance[status.value]}</Text>
                <Text style={[styles.statusLabel, { color: tone.ink }]}>{status.label}</Text>
              </View>
            );
          })}
        </View>
      </Card>

      <Text style={styles.heading}>Materi yang perlu diperkuat</Text>
      {weakMaterials.length ? (
        <>
          <Text style={styles.hint}>Dari tugas yang nilainya di bawah KKM {KKM_PERCENT}.</Text>
          {weakMaterials.map(({ material, assignments: items }) => (
            <Card
              key={material.id}
              style={styles.weak}
              onPress={() => navigation.navigate(ROUTES.DETAIL_MATERI, { materialId: material.id })}
            >
              <View style={styles.weakBar} />
              <View style={styles.weakBody}>
                <Text style={styles.weakSubject}>{material.class?.subject}</Text>
                <Text style={styles.weakTitle}>{material.title}</Text>
                {items.map((item) => (
                  <View key={item.id} style={styles.weakItem}>
                    <Ionicons name="alert-circle" size={13} color={colors.creamText} />
                    <Text style={styles.weakItemText} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.weakScore}>{item.percent}</Text>
                  </View>
                ))}
                <View style={styles.weakLink}>
                  <Text style={styles.weakLinkText}>Pelajari lagi</Text>
                  <Ionicons name="arrow-forward" size={14} color={colors.primaryDark} />
                </View>
              </View>
            </Card>
          ))}
        </>
      ) : (
        <Card style={styles.allGood}>
          <Mascot size={78} mood={graded.length ? 'celebrate' : 'think'} />
          <View style={styles.allGoodText}>
            <Text style={styles.allGoodTitle}>{graded.length ? 'Semua nilai di atas KKM' : 'Belum ada nilai'}</Text>
            <Text style={styles.allGoodMessage}>
              {graded.length
                ? 'Pertahankan! Materi yang perlu diperkuat akan muncul di sini jika ada nilai di bawah KKM.'
                : 'Materi yang perlu diperkuat akan muncul setelah tugasmu dinilai guru.'}
            </Text>
          </View>
        </Card>
      )}

      <Text style={styles.heading}>Riwayat nilai</Text>
      {graded.length ? (
        graded.map((item) => {
          const passed = item.percent >= KKM_PERCENT;
          return (
            <Card
              key={item.id}
              style={styles.grade}
              onPress={() =>
                navigation.navigate(ROUTES.DETAIL_NILAI_TUGAS, {
                  assignmentId: item.id,
                  submissionId: item.submission.id,
                })
              }
            >
              <View style={styles.gradeInfo}>
                <Text style={styles.gradeTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={[styles.gradeMeta, item.late && styles.gradeLate]} numberOfLines={1}>
                  {item.class?.subject} · {item.type === 'latihan' ? 'Latihan' : 'Tugas'}
                  {item.late ? ' · terlambat' : ''}
                </Text>
                {item.submission.feedback ? (
                  <View style={styles.feedbackRow}>
                    <Ionicons name="chatbubble-ellipses-outline" size={13} color={colors.textMuted} />
                    <Text style={styles.feedback} numberOfLines={2}>
                      {item.submission.feedback}
                    </Text>
                  </View>
                ) : null}
              </View>
              <View style={[styles.score, passed ? styles.scorePass : styles.scoreLow]}>
                <Text style={[styles.scoreText, !passed && styles.scoreTextLow]}>{item.percent}</Text>
              </View>
            </Card>
          );
        })
      ) : (
        <Text style={styles.empty}>Belum ada tugas yang dinilai.</Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },

  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.md,
    overflow: 'hidden',
    ...shadow.strong,
  },
  circle: { position: 'absolute', borderRadius: radius.pill, backgroundColor: '#FFFFFF' },
  circleBig: { width: 170, height: 170, right: -50, top: -70, opacity: 0.15 },
  sparkle: { position: 'absolute', top: spacing.md, right: spacing.lg },
  ringWrap: { padding: 5, borderRadius: radius.pill, backgroundColor: colors.white },
  ringValue: { fontFamily: fonts.black, fontSize: fontSize.title, color: colors.text },
  heroText: { flex: 1, marginLeft: spacing.md },
  heroEyebrow: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, color: 'rgba(255,255,255,0.9)', letterSpacing: 0.3 },
  heroTitle: { fontFamily: fonts.black, fontSize: fontSize.title, color: colors.white, marginTop: 2 },
  heroSub: { fontFamily: fonts.semibold, fontSize: fontSize.caption + 1, color: 'rgba(255,255,255,0.92)', marginTop: spacing.xs },

  stats: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },

  sectionRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  sectionIcon: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  sectionTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.body + 1, color: colors.text },

  classRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm + 2 },
  classDot: { width: 10, height: 10, borderRadius: 5, marginRight: spacing.sm + 2 },
  classText: { flex: 1 },
  classTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.xs + 2 },
  classLabel: { flex: 1, fontFamily: fonts.bold, fontSize: fontSize.caption + 1, color: colors.text },
  classValue: { fontFamily: fonts.extrabold, fontSize: fontSize.caption + 1, color: colors.textMuted },

  statusRow: { flexDirection: 'row', gap: spacing.sm },
  statusBox: { flex: 1, alignItems: 'center', borderRadius: radius.md, paddingVertical: spacing.sm + 4, paddingHorizontal: 4 },
  statusValue: { fontFamily: fonts.black, fontSize: fontSize.title, marginTop: 2 },
  statusLabel: { fontFamily: fonts.bold, fontSize: fontSize.caption - 2, textAlign: 'center' },
  attendanceShort: { fontFamily: fonts.black, fontSize: fontSize.caption },

  heading: { fontFamily: fonts.black, fontSize: fontSize.subtitle + 1, color: colors.text, marginTop: spacing.sm, marginBottom: spacing.xs },
  hint: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted, marginBottom: spacing.sm },
  empty: { fontFamily: fonts.semibold, fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs },

  weak: { flexDirection: 'row', padding: 0, overflow: 'hidden' },
  weakBar: { width: 5, backgroundColor: '#E0A000' },
  weakBody: { flex: 1, padding: spacing.md },
  weakSubject: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, color: colors.creamText },
  weakTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.body + 1, color: colors.text, marginTop: 1 },
  weakItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.md,
    backgroundColor: colors.cream,
  },
  weakItemText: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.caption + 1, color: colors.text },
  weakScore: { fontFamily: fonts.black, fontSize: fontSize.body, color: colors.danger },
  weakLink: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.sm + 2 },
  weakLinkText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption + 1, color: colors.primaryDark },

  allGood: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.xs },
  allGoodText: { flex: 1, marginLeft: spacing.sm },
  allGoodTitle: { fontFamily: fonts.black, fontSize: fontSize.body + 1, color: colors.text },
  allGoodMessage: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2, lineHeight: 17 },

  grade: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.xs, marginBottom: spacing.sm },
  gradeInfo: { flex: 1, marginRight: spacing.sm },
  gradeTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text },
  gradeMeta: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
  gradeLate: { color: colors.danger },
  feedbackRow: { flexDirection: 'row', gap: 5, marginTop: spacing.xs + 2 },
  feedback: { flex: 1, fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.text, lineHeight: 17 },
  score: { width: 50, height: 50, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  scorePass: { backgroundColor: colors.mint },
  scoreLow: { backgroundColor: colors.rose },
  scoreText: { fontFamily: fonts.black, fontSize: fontSize.subtitle + 1, color: colors.successDark },
  scoreTextLow: { color: colors.danger },
});