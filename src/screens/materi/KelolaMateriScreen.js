// Kelola Materi (tab guru) — daftar materi per kelas: urutkan, ubah, hapus, dan tambah materi.
// Pemilik: PJ-2 (tampilan baru: PJ-1).
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, Card, ClassPicker, EmptyState, InfoBox, LoadingView, ProgressBar, Screen } from '../../components';
import useTeachingClass from '../../hooks/useTeachingClass';
import { ROUTES } from '../../navigation/routes';
import { getClassMembers } from '../../services/kelas';
import { MATERIAL_TYPE_LABELS, deleteMaterial, getCompletionCounts, getMaterials, saveMaterialOrder } from '../../services/materi';
import { colors, fonts, fontSize, radius, spacing } from '../../theme';
import { toneFor } from '../../theme/tones';
import { TYPE_ICONS } from './MateriParts';

function IconButton({ icon, label, onPress, disabled, danger }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.iconButton, danger && styles.iconDanger, (pressed || disabled) && styles.dimmed]}
    >
      <Ionicons name={icon} size={16} color={danger ? colors.danger : colors.primaryDark} />
    </Pressable>
  );
}

// Materi satu kelas + jumlah siswa yang sudah menyelesaikan tiap materi.
async function fetchClassMaterials(classId) {
  const [materials, counts, members] = await Promise.all([
    getMaterials(classId),
    getCompletionCounts(classId),
    getClassMembers(classId),
  ]);
  return { classId, materials, counts, memberCount: members.length };
}

export default function KelolaMateriScreen({ navigation }) {
  const { classes, classId, setClassId, kelas, loading: loadingClasses, error: classError, reload } = useTeachingClass();
  const [data, setData] = useState(null); // { classId, materials, counts, memberCount }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  // Dipakai ulang setelah mengubah urutan / menghapus / tarik-untuk-refresh.
  const load = useCallback(async () => {
    if (!classId) return;
    try {
      setData(await fetchClassMaterials(classId));
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, [classId]);

  // Muat saat kelas berganti atau daftar kelas dimuat ulang (setiap layar mendapat fokus).
  // setState hanya di dalam .then supaya tidak memicu render berantai.
  useEffect(() => {
    if (!classId) return undefined;
    let active = true;
    fetchClassMaterials(classId)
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

  async function handleRefresh() {
    setRefreshing(true);
    await reload();
    await load();
    setRefreshing(false);
  }

  async function move(index, direction) {
    const list = [...data.materials];
    const target = index + direction;
    [list[index], list[target]] = [list[target], list[index]];
    setData({ ...data, materials: list });
    setBusy(true);
    try {
      await saveMaterialOrder(list);
      await load();
    } catch (e) {
      setError(e.message);
      await load();
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete(material) {
    Alert.alert('Hapus materi?', `"${material.title}" dan berkasnya akan dihapus. Tugas yang terkait tetap ada.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await deleteMaterial(material);
            await load();
          } catch (e) {
            setError(e.message);
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  }

  if (loadingClasses) return <LoadingView />;

  if (!classes.length) {
    return (
      <Screen edges={[]}>
        {classError ? <InfoBox tone="rose" message={classError} style={styles.gap} /> : null}
        <EmptyState title="Belum ada kelas" message="Buat kelas dulu sebelum menambahkan materi." />
        <Button title="Buat Kelas" onPress={() => navigation.navigate(ROUTES.BUAT_KELAS)} />
      </Screen>
    );
  }

  const ready = data && data.classId === classId;
  const tone = toneFor(kelas?.subject);

  return (
    <Screen edges={[]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <ClassPicker classes={classes} classId={classId} onChange={setClassId} />
      <Button
        title="Tambah Materi"
        icon="add"
        onPress={() => navigation.navigate(ROUTES.TAMBAH_MATERI, { classId })}
        style={styles.add}
      />

      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      {!ready ? (
        <LoadingView />
      ) : data.materials.length === 0 ? (
        <EmptyState title="Belum ada materi" message={`Tambahkan materi pertama untuk ${kelas?.name}.`} />
      ) : (
        <>
          <View style={styles.hintRow}>
            <Ionicons name="swap-vertical" size={14} color={colors.textMuted} />
            <Text style={styles.hint}>Urutan di bawah = urutan bab yang dilihat siswa.</Text>
          </View>
          {data.materials.map((material, index) => {
            const done = data.counts[material.id] ?? 0;
            return (
              <Card
                key={material.id}
                onPress={() => navigation.navigate(ROUTES.DETAIL_MATERI, { materialId: material.id })}
              >
                <View style={styles.cardTop}>
                  <View style={[styles.cardIcon, { backgroundColor: tone.bg }]}>
                    <Ionicons name={TYPE_ICONS[material.type]} size={18} color={tone.ink} />
                  </View>
                  <View style={styles.cardText}>
                    <Text style={styles.eyebrow}>Bab {index + 1}</Text>
                    <Text style={styles.cardTitle} numberOfLines={2}>
                      {material.title}
                    </Text>
                  </View>
                  <Badge label={MATERIAL_TYPE_LABELS[material.type]} tone="lavender" />
                </View>

                <View style={styles.progressRow}>
                  <ProgressBar value={data.memberCount ? done / data.memberCount : 0} height={6} style={styles.progress} />
                  <Text style={styles.meta}>
                    {done}/{data.memberCount} selesai
                  </Text>
                </View>

                <View style={styles.actions}>
                  <IconButton icon="arrow-up" label="Naikkan urutan" disabled={busy || index === 0} onPress={() => move(index, -1)} />
                  <IconButton
                    icon="arrow-down"
                    label="Turunkan urutan"
                    disabled={busy || index === data.materials.length - 1}
                    onPress={() => move(index, 1)}
                  />
                  <View style={styles.actionsSpacer} />
                  <IconButton
                    icon="create-outline"
                    label="Ubah materi"
                    disabled={busy}
                    onPress={() => navigation.navigate(ROUTES.TAMBAH_MATERI, { materialId: material.id })}
                  />
                  <IconButton icon="trash-outline" label="Hapus materi" danger disabled={busy} onPress={() => confirmDelete(material)} />
                </View>
              </Card>
            );
          })}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },
  add: { marginBottom: spacing.lg },
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing.sm },
  hint: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted },
  dimmed: { opacity: 0.45 },

  cardTop: { flexDirection: 'row', alignItems: 'center' },
  cardIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  cardText: { flex: 1, paddingRight: spacing.sm },
  eyebrow: { fontFamily: fonts.bold, fontSize: fontSize.caption - 1, color: colors.primary },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.body + 1, color: colors.text, marginTop: 1 },

  progressRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  progress: { flex: 1 },
  meta: { fontFamily: fonts.bold, fontSize: fontSize.caption, color: colors.textMuted },

  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginTop: spacing.md,
    paddingTop: spacing.sm + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionsSpacer: { flex: 1 },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconDanger: { backgroundColor: colors.rose },
});