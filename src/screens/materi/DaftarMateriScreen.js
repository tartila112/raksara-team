// Materi (tab siswa) — daftar materi per kelas beserta status selesai.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
// Materi berikutnya yang belum selesai disorot, materi yang sudah selesai berwarna hijau.
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, EmptyState, InfoBox, LoadingView, ProgressBar, ProgressRing, Screen } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { getJoinedClasses } from '../../services/kelas';
import { MATERIAL_TYPE_LABELS, getMyMaterialsByClass } from '../../services/materi';
import { colors, fonts, fontSize, gradients, radius, shadow, spacing } from '../../theme';
import { toneFor } from '../../theme/tones';
import { TYPE_ICONS } from './MateriParts';

function MaterialCard({ material, position, isNext, tone, onPress }) {
  const done = material.is_completed;
  const label = `Bab ${position} · ${MATERIAL_TYPE_LABELS[material.type]}`;

  const content = (
    <>
      <View style={[styles.cardIcon, { backgroundColor: done ? colors.white : isNext ? 'rgba(255,255,255,0.25)' : tone.bg }]}>
        <Ionicons
          name={TYPE_ICONS[material.type]}
          size={20}
          color={done ? colors.successDark : isNext ? colors.white : tone.ink}
        />
      </View>
      <View style={styles.cardText}>
        <Text style={[styles.cardEyebrow, isNext && styles.textOnGradient, done && styles.textDone]}>
          {isNext ? 'Lanjutkan belajar' : label}
        </Text>
        <Text style={[styles.cardTitle, isNext && styles.textOnGradient]} numberOfLines={2}>
          {material.title}
        </Text>
      </View>
      <View style={[styles.cardAction, done && styles.cardActionDone]}>
        <Ionicons name={done ? 'checkmark' : 'arrow-forward'} size={18} color={done ? colors.white : colors.primary} />
      </View>
    </>
  );

  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.cardShell, pressed && styles.pressed]}>
      {isNext ? (
        <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.card, styles.cardNext]}>
          {content}
        </LinearGradient>
      ) : (
        <View style={[styles.card, done ? styles.cardDone : styles.cardIdle]}>{content}</View>
      )}
    </Pressable>
  );
}

export default function DaftarMateriScreen({ navigation }) {
  const [data, setData] = useState(null); // { classCount, groups }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [classes, groups] = await Promise.all([getJoinedClasses(), getMyMaterialsByClass()]);
      setData({ classCount: classes.length, groups });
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

  if (!data && !error) return <LoadingView />;

  const all = data?.groups.flatMap((group) => group.materials) ?? [];
  const completed = all.filter((item) => item.is_completed).length;
  const ratio = all.length ? completed / all.length : 0;

  return (
    <Screen edges={[]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      {data && data.classCount === 0 ? (
        <View>
          <EmptyState title="Kamu belum bergabung ke kelas" message="Gabung kelas dengan kode dari guru untuk melihat materi." />
          <Button title="Gabung Kelas" icon="arrow-forward" onPress={() => navigation.navigate(ROUTES.GABUNG_KELAS)} />
        </View>
      ) : data ? (
        <>
          <Card style={styles.summary}>
            <ProgressRing value={ratio} size={78} stroke={9}>
              <Text style={styles.ringValue}>{Math.round(ratio * 100)}%</Text>
            </ProgressRing>
            <View style={styles.summaryText}>
              <Text style={styles.summaryTitle}>Materi selesai</Text>
              <Text style={styles.summaryValue}>
                {completed} dari {all.length} materi
              </Text>
              <Text style={styles.summaryHint}>
                {all.length && completed === all.length ? 'Semua materi sudah selesai. Hebat!' : 'Lanjutkan dari materi yang disorot.'}
              </Text>
            </View>
          </Card>

          {all.length === 0 ? (
            <EmptyState title="Belum ada materi" message="Materi dari guru akan muncul di sini." />
          ) : (
            data.groups.map((group) => {
              const nextId = group.materials.find((item) => !item.is_completed)?.id;
              const tone = toneFor(group.class.subject);
              const groupDone = group.materials.filter((item) => item.is_completed).length;
              return (
                <View key={group.class.id} style={styles.group}>
                  <View style={styles.groupHead}>
                    <View style={[styles.groupDot, { backgroundColor: tone.color }]} />
                    <View style={styles.groupText}>
                      <Text style={styles.groupTitle}>{group.class.subject}</Text>
                      <Text style={styles.groupMeta}>
                        {group.class.name} · {groupDone}/{group.materials.length} selesai
                      </Text>
                    </View>
                  </View>
                  <ProgressBar value={group.materials.length ? groupDone / group.materials.length : 0} height={6} style={styles.groupBar} />
                  {group.materials.map((material, index) => (
                    <MaterialCard
                      key={material.id}
                      material={material}
                      position={index + 1}
                      isNext={material.id === nextId}
                      tone={tone}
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
  gap: { marginBottom: spacing.md },
  pressed: { transform: [{ scale: 0.98 }] },

  summary: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  ringValue: { fontFamily: fonts.black, fontSize: fontSize.body + 1, color: colors.text },
  summaryText: { flex: 1, marginLeft: spacing.md },
  summaryTitle: { fontFamily: fonts.bold, fontSize: fontSize.caption + 1, color: colors.textMuted },
  summaryValue: { fontFamily: fonts.black, fontSize: fontSize.title, color: colors.text, marginTop: 2 },
  summaryHint: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },

  group: { marginBottom: spacing.md },
  groupHead: { flexDirection: 'row', alignItems: 'center' },
  groupDot: { width: 10, height: 10, borderRadius: 5, marginRight: spacing.sm + 2 },
  groupText: { flex: 1 },
  groupTitle: { fontFamily: fonts.black, fontSize: fontSize.subtitle, color: colors.text },
  groupMeta: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted },
  groupBar: { marginTop: spacing.sm, marginBottom: spacing.md },

  cardShell: { marginBottom: spacing.sm + 2, borderRadius: radius.lg, ...shadow.soft },
  card: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, padding: spacing.md, minHeight: 78 },
  cardIdle: { backgroundColor: colors.white, borderWidth: 1, borderColor: '#F1ECFB' },
  cardNext: { borderWidth: 0 },
  cardDone: { backgroundColor: colors.mint, borderWidth: 1, borderColor: colors.mintBorder },
  cardIcon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  cardText: { flex: 1 },
  cardEyebrow: { fontFamily: fonts.bold, fontSize: fontSize.caption - 1, color: colors.primary },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.body + 1, color: colors.text, marginTop: 2 },
  textOnGradient: { color: colors.white },
  textDone: { color: colors.successDark },
  cardAction: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.sm,
  },
  cardActionDone: { backgroundColor: colors.success },
});