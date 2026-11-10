// Potongan tampilan bersama layar Detail Materi & Video Materi. Pemilik: PJ-2 (tampilan baru: PJ-1).
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, InfoBox, SegmentedControl } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { setMaterialCompleted } from '../../services/materi';
import { colors, fonts, fontSize, radius, spacing } from '../../theme';
import { playFeedback } from '../../lib/feedback';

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
    playFeedback('materi');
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
          icon="create-outline"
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
          <View style={styles.doneIcon}>
            <Ionicons name="checkmark" size={14} color={colors.white} />
          </View>
          <Text style={styles.doneText}>Materi ini sudah kamu selesaikan</Text>
        </View>
      ) : null}
      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      {latihan ? (
        <Button
          title="Lanjut ke Latihan Soal"
          icon="arrow-forward"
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
        <Button
          title="Tandai Selesai"
          icon="checkmark"
          loading={saving}
          onPress={() => run(markCompleted)}
          style={styles.gap}
        />
      ) : null}

      {next && (isCompleted || latihan) ? (
        <Button
          title="Materi Berikutnya"
          icon="arrow-forward"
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
  done: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
    padding: spacing.sm + 2,
    borderRadius: radius.lg,
    backgroundColor: colors.mint,
  },
  doneIcon: {
    width: 22,
    height: 22,
    borderRadius: radius.pill,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption + 1, color: colors.successDark },
});