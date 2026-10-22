// Materi (tab siswa) — daftar materi per kelas beserta status selesai.
// Pemilik: PJ-2.
// Gaya kartu mengikuti "Lanjutkan belajar" di mockup Beranda: materi berikutnya disorot ungu,
// materi selesai hijau.
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Button, EmptyState, LoadingView, ProgressBar, Screen } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { getJoinedClasses } from '../../services/kelas';
import { MATERIAL_TYPE_LABELS, getMyMaterialsByClass } from '../../services/materi';
import { colors, fontSize, radius, spacing } from '../../theme';
import { TYPE_ICONS } from './MateriParts';

function MaterialCard({ material, position, isNext, onPress }) {
  const done = material.is_completed;
  const tone = done ? styles.cardDone : isNext ? styles.cardNext : styles.cardIdle;
  const eyebrow = isNext ? 'MATERI BERIKUTNYA' : `BAB ${position} · ${MATERIAL_TYPE_LABELS[material.type].toUpperCase()}`;

  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.card, tone, pressed && styles.pressed]}>
      <View style={styles.cardIcon}>
        <Ionicons name={TYPE_ICONS[material.type]} size={20} color={colors.text} />
      </View>
      <View style={styles.cardText}>
        <Text style={styles.cardEyebrow}>{eyebrow}</Text>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {material.title}
        </Text>
      </View>
      <View style={styles.cardAction}>
        <Ionicons name={done ? 'checkmark' : 'arrow-forward'} size={18} color={done ? colors.successDark : colors.text} />
      </View>
    </Pressable>
  );
}

export default function DaftarMateriScreen({ navigation }) {
  const [data, setData] = useState(null); // { classCount, groups }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [classes, groups] = await Promise.all([getJoinedClasses(), getMyMaterialsByClass()]);
      setData({ classCount: classes.length, groups });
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

  if (!data && !error) return <LoadingView />;

  const all = data?.groups.flatMap((group) => group.materials) ?? [];
  const completed = all.filter((item) => item.is_completed).length;

  return (
    <Screen edges={[]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {data && data.classCount === 0 ? (
        <View>
          <EmptyState title="Kamu belum bergabung ke kelas" message="Gabung kelas dengan kode dari guru untuk melihat materi." />
          <Button title="Gabung Kelas" onPress={() => navigation.navigate(ROUTES.GABUNG_KELAS)} />
        </View>
      ) : data ? (
        <>
          <View style={styles.summary}>
            <View style={styles.summaryRow}>
              <View>
                <Text style={styles.summaryLabel}>Materi selesai</Text>
                <Text style={styles.summaryValue}>
                  {completed}/{all.length}
                </Text>
              </View>
              <Ionicons name="book" size={34} color={colors.violet} />
            </View>
            <ProgressBar value={all.length ? completed / all.length : 0} style={styles.summaryBar} />
          </View>

          {all.length === 0 ? (
            <EmptyState title="Belum ada materi" message="Materi dari guru akan muncul di sini." />
          ) : (
            data.groups.map((group) => {
              const nextId = group.materials.find((item) => !item.is_completed)?.id;
              return (
                <View key={group.class.id} style={styles.group}>
                  <Text style={styles.groupTitle}>{group.class.subject}</Text>
                  <Text style={styles.groupMeta}>
                    {group.class.name} · {group.materials.filter((item) => item.is_completed).length}/{group.materials.length}{' '}
                    selesai
                  </Text>
                  {group.materials.map((material, index) => (
                    <MaterialCard
                      key={material.id}
                      material={material}
                      position={index + 1}
                      isNext={material.id === nextId}
                      onPress={() =>
                        navigation.navigate(material.type === 'video' ? ROUTES.VIDEO_MATERI : ROUTES.DETAIL_MATERI, {
                          materialId: material.id,
                        })
                      }
                    />
                  ))}
                </View>
              );
            })
          )}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.danger, fontSize: fontSize.caption, marginBottom: spacing.md },
  summary: { backgroundColor: colors.periwinkle, borderRadius: radius.lg, padding: spacing.md + 4, marginBottom: spacing.lg },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLabel: { fontSize: fontSize.caption + 1, color: colors.primaryDark },
  summaryValue: { fontSize: fontSize.heading + 4, fontWeight: '700', color: colors.text },
  summaryBar: { marginTop: spacing.md, backgroundColor: 'rgba(255,255,255,0.7)' },

  group: { marginBottom: spacing.md },
  groupTitle: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.text },
  groupMeta: { fontSize: fontSize.caption, color: colors.textMuted, marginBottom: spacing.sm },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.lg + 4,
    borderWidth: 1,
    padding: spacing.md,
    paddingVertical: spacing.lg,
    marginBottom: spacing.sm + 2,
  },
  cardIdle: { backgroundColor: colors.background, borderColor: colors.lavenderBorder },
  cardNext: { backgroundColor: colors.violetSoft, borderColor: colors.violetSoft },
  cardDone: { backgroundColor: colors.mint, borderColor: colors.mint },
  pressed: { opacity: 0.75 },
  cardIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  cardText: { flex: 1 },
  cardEyebrow: { fontSize: fontSize.caption - 2, fontWeight: '700', color: colors.primaryDark, letterSpacing: 0.3 },
  cardTitle: { fontSize: fontSize.subtitle + 1, fontWeight: '700', color: colors.text, marginTop: 2 },
  cardAction: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.sm,
  },
});
