// Potongan tampilan bersama layar Detail Materi & Video Materi. Pemilik: PJ-2.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, SegmentedControl } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { setMaterialCompleted } from '../../services/materi';
import { colors, fontSize, spacing } from '../../theme';

export const TYPE_ICONS = { gambar: 'image-outline', video: 'play-circle-outline', modul: 'document-text-outline' };

// "Teks | Video". Video hanya aktif untuk materi bertipe video.
export function MateriTabs({ detail, active, navigation }) {
  const isVideo = detail.material.type === 'video';
  return (
    <SegmentedControl
      style={styles.tabs}
      value={active}
      options={[
        { value: 'teks', label: 'Teks' },
        { value: 'video', label: 'Video', disabled: !isVideo },
      ]}
      onChange={(value) => {
        const route = value === 'video' ? ROUTES.VIDEO_MATERI : ROUTES.DETAIL_MATERI;
        navigation.replace(route, { materialId: detail.material.id });
      }}
    />
  );
}

// Tombol di bawah materi.
// Siswa: "Lanjut ke Latihan Soal" (jika ada latihan terkait) atau "Tandai Selesai" → "Materi Berikutnya".
//        Membuka latihan juga menandai materi selesai.
// Guru:  "Edit Materi" + "Pratinjau Soal" (jika ada latihan terkait).
export function MaterialActions({ detail, navigation, onCompleted }) {
  const { role } = useAuth();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const { material, latihan, next, isCompleted } = detail;

  async function markCompleted() {
    if (isCompleted) return;
    await setMaterialCompleted(material.id, true);
    onCompleted?.();
  }

  async function run(action) {
    setError(null);
    setSaving(true);
    try {
      await action();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  if (role === 'guru') {
    return (
      <View>
        <Button
          title="Edit Materi"
          onPress={() => navigation.navigate(ROUTES.TAMBAH_MATERI, { materialId: material.id })}
          style={styles.gap}
        />
        {latihan ? (
          <Button
            title="Pratinjau Latihan Soal"
            variant="secondary"
            onPress={() => navigation.navigate(ROUTES.LATIHAN_SOAL, { assignmentId: latihan.id })}
          />
        ) : null}
      </View>
    );
  }

  return (
    <View>
      {isCompleted ? (
        <View style={styles.done}>
          <Ionicons name="checkmark-circle" size={18} color={colors.successDark} />
          <Text style={styles.doneText}>Materi ini sudah kamu selesaikan</Text>
        </View>
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {latihan ? (
        <Button
          title="Lanjut ke Latihan Soal"
          loading={saving}
          onPress={() =>
            run(async () => {
              await markCompleted();
              navigation.navigate(ROUTES.LATIHAN_SOAL, { assignmentId: latihan.id });
            })
          }
          style={styles.gap}
        />
      ) : null}

      {!isCompleted && !latihan ? (
        <Button title="Tandai Selesai" loading={saving} onPress={() => run(markCompleted)} style={styles.gap} />
      ) : null}

      {next && (isCompleted || latihan) ? (
        <Button
          title="Materi Berikutnya →"
          variant={latihan ? 'secondary' : 'primary'}
          onPress={() => navigation.replace(ROUTES.DETAIL_MATERI, { materialId: next.id })}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { marginBottom: spacing.md },
  gap: { marginBottom: spacing.sm + 2 },
  error: { color: colors.danger, fontSize: fontSize.caption, marginBottom: spacing.sm },
  done: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.md },
  doneText: { fontSize: fontSize.caption + 1, color: colors.successDark, fontWeight: '600' },
});
