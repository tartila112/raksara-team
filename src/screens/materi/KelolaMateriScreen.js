// Kelola Materi (tab guru) — daftar materi per kelas: urutkan, ubah, hapus, dan tambah materi.
// Pemilik: PJ-2.
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, EmptyState, LoadingView, Screen, SelectInput } from '../../components';
import useTeachingClass from '../../hooks/useTeachingClass';
import { ROUTES } from '../../navigation/routes';
import { getClassMembers } from '../../services/kelas';
import { MATERIAL_TYPE_LABELS, deleteMaterial, getCompletionCounts, getMaterials, saveMaterialOrder } from '../../services/materi';
import { colors, fontSize, radius, spacing } from '../../theme';
import { TYPE_ICONS } from './MateriParts';

function IconButton({ icon, label, onPress, disabled, danger }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.iconButton, (pressed || disabled) && styles.dimmed]}
    >
      <Ionicons name={icon} size={18} color={danger ? colors.danger : colors.primaryDark} />
    </Pressable>
  );
}

export default function KelolaMateriScreen({ navigation }) {
  const { classes, classId, kelas, loading: loadingClasses, error: classError, reload, selectProps } = useTeachingClass();
  const [data, setData] = useState(null); // { materials, counts, memberCount }
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!classId) return;
    setError(null);
    try {
      const [materials, counts, members] = await Promise.all([
        getMaterials(classId),
        getCompletionCounts(classId),
        getClassMembers(classId),
      ]);
      setData({ classId, materials, counts, memberCount: members.length });
    } catch (e) {
      setError(e.message);
    }
  }, [classId]);

  // Muat ulang saat kelas berganti atau daftar kelas dimuat ulang (setiap layar mendapat fokus).
  useEffect(() => {
    load();
  }, [load, classes]);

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
        {classError ? <Text style={styles.error}>{classError}</Text> : null}
        <EmptyState title="Belum ada kelas" message="Buat kelas dulu sebelum menambahkan materi." />
        <Button title="Buat Kelas" onPress={() => navigation.navigate(ROUTES.BUAT_KELAS)} />
      </Screen>
    );
  }

  const ready = data && data.classId === classId;

  return (
    <Screen edges={[]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <SelectInput {...selectProps} />
      <Button
        title="+ Tambah Materi"
        onPress={() => navigation.navigate(ROUTES.TAMBAH_MATERI, { classId })}
        style={styles.add}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {!ready ? (
        <LoadingView />
      ) : data.materials.length === 0 ? (
        <EmptyState title="Belum ada materi" message={`Tambahkan materi pertama untuk ${kelas?.name}.`} />
      ) : (
        <>
          <Text style={styles.hint}>Urutan di bawah = urutan bab yang dilihat siswa.</Text>
          {data.materials.map((material, index) => {
            const done = data.counts[material.id] ?? 0;
            return (
              <Pressable
                key={material.id}
                onPress={() => navigation.navigate(ROUTES.DETAIL_MATERI, { materialId: material.id })}
                accessibilityRole="button"
                style={({ pressed }) => [styles.card, pressed && styles.dimmed]}
              >
                <View style={styles.cardTop}>
                  <View style={styles.cardIcon}>
                    <Ionicons name={TYPE_ICONS[material.type]} size={18} color={colors.violet} />
                  </View>
                  <View style={styles.cardText}>
                    <Text style={styles.eyebrow}>BAB {index + 1}</Text>
                    <Text style={styles.cardTitle} numberOfLines={2}>
                      {material.title}
                    </Text>
                  </View>
                  <Badge label={MATERIAL_TYPE_LABELS[material.type]} tone="lavender" />
                </View>
                <View style={styles.cardBottom}>
                  <Text style={styles.meta}>
                    {done}/{data.memberCount} siswa selesai
                  </Text>
                  <View style={styles.actions}>
                    <IconButton icon="arrow-up" label="Naikkan urutan" disabled={busy || index === 0} onPress={() => move(index, -1)} />
                    <IconButton
                      icon="arrow-down"
                      label="Turunkan urutan"
                      disabled={busy || index === data.materials.length - 1}
                      onPress={() => move(index, 1)}
                    />
                    <IconButton
                      icon="create-outline"
                      label="Ubah materi"
                      disabled={busy}
                      onPress={() => navigation.navigate(ROUTES.TAMBAH_MATERI, { materialId: material.id })}
                    />
                    <IconButton icon="trash-outline" label="Hapus materi" danger disabled={busy} onPress={() => confirmDelete(material)} />
                  </View>
                </View>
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
  hint: { fontSize: fontSize.caption, color: colors.textMuted, marginBottom: spacing.sm },
  card: {
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm + 2,
    backgroundColor: colors.background,
  },
  dimmed: { opacity: 0.5 },
  cardTop: { flexDirection: 'row', alignItems: 'center' },
  cardIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  cardText: { flex: 1, paddingRight: spacing.sm },
  eyebrow: { fontSize: fontSize.caption - 2, fontWeight: '700', color: colors.violet },
  cardTitle: { fontSize: fontSize.body + 1, fontWeight: '700', color: colors.text, marginTop: 2 },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  meta: { fontSize: fontSize.caption, color: colors.textMuted },
  actions: { flexDirection: 'row', gap: spacing.xs },
  iconButton: { padding: spacing.xs + 2, borderRadius: radius.sm, backgroundColor: colors.surface },
});
