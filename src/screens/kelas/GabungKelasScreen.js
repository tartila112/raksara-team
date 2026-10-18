// Gabung Kelas — Siswa memasukkan kode kelas dari guru (langkah 1 dari 2).
// Pemilik: PJ-1. Tampil otomatis setelah login jika siswa belum punya kelas.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppTextInput, Button, InfoBox, Screen, StepHeader } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { joinClass } from '../../services/kelas';
import { colors, fontSize, spacing } from '../../theme';

export default function GabungKelasScreen({ navigation }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleJoin() {
    if (!code.trim()) {
      setError('Isi kode kelas.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const classId = await joinClass(code);
      navigation.navigate(ROUTES.BERHASIL_BERGABUNG, { classId });
    } catch (joinError) {
      setError(joinError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <StepHeader step="Langkah 1 / 2" />
      <Text style={styles.title}>Gabung Kelas</Text>
      <Text style={styles.subtitle}>
        Masukkan kode yang dibagikan guru agar materi, tugas, dan progres kelas muncul di akunmu.
      </Text>

      <AppTextInput
        label="Kode kelas"
        placeholder="Contoh: RKSJAR"
        value={code}
        onChangeText={(text) => setCode(text.toUpperCase())}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={12}
        hint="Minta kode kelas kepada guru yang membuat kelas."
        error={error}
        onSubmitEditing={handleJoin}
      />

      <InfoBox
        title="Setelah bergabung"
        message="Materi, pengumpulan tugas, nilai, dan progres belajar kelas akan muncul pada dashboard siswa."
        style={styles.info}
      />

      <View style={styles.spacer} />

      <Button title="Gabung Kelas" onPress={handleJoin} loading={submitting} style={styles.gap} />
      <Button
        title="Sudah punya kelas? Lanjut ke Dashboard"
        variant="secondary"
        onPress={() => navigation.reset({ index: 0, routes: [{ name: ROUTES.SISWA_TABS }] })}
      />
      <Text style={styles.footnote}>Langkah ini hanya diperlukan saat pertama kali bergabung ke kelas.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: fontSize.heading + 2, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: fontSize.body, color: colors.textMuted, lineHeight: 20, marginTop: spacing.sm, marginBottom: spacing.lg },
  info: { marginTop: spacing.lg },
  spacer: { flex: 1, minHeight: spacing.xl },
  gap: { marginBottom: spacing.sm },
  footnote: { fontSize: fontSize.caption - 1, color: colors.textMuted, marginTop: spacing.md },
});
