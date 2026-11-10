// Gabung Kelas — Siswa memasukkan kode kelas dari guru (langkah 1 dari 2).
// Pemilik: PJ-1. Tampil otomatis setelah login jika siswa belum punya kelas.
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, InfoBox, Mascot, Screen, StepHeader } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { joinClass } from '../../services/kelas';
import { colors, fonts, fontSize, radius, spacing } from '../../theme';

export default function GabungKelasScreen({ navigation }) {
  const [code, setCode] = useState('');
  const [focused, setFocused] = useState(false);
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

      <View style={styles.hero}>
        <Mascot size={120} mood="happy" />
      </View>
      <Text style={styles.title}>Gabung Kelas</Text>
      <Text style={styles.subtitle}>
        Masukkan kode dari guru agar materi, tugas, dan progres kelas muncul di akunmu.
      </Text>

      <Card>
        <Text style={styles.label}>Kode kelas</Text>
        {/* Gaya fokus hanya mengubah warna (tanpa bayangan) supaya keyboard tidak tertutup lagi. */}
        <TextInput
          placeholder="RKSJAR"
          placeholderTextColor="#C9C3DD"
          value={code}
          onChangeText={(text) => setCode(text.toUpperCase().replace(/\s/g, ''))}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={12}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={handleJoin}
          style={[styles.codeInput, focused && styles.codeInputFocused, error && styles.codeInputError]}
          accessibilityLabel="Kode kelas"
        />
        {error ? (
          <View style={styles.errorRow}>
            <Ionicons name="alert-circle" size={14} color={colors.danger} />
            <Text style={styles.error}>{error}</Text>
          </View>
        ) : (
          <Text style={styles.hint}>Minta kode kelas kepada guru yang membuat kelas.</Text>
        )}
      </Card>

      <InfoBox
        title="Setelah bergabung"
        message="Materi, pengumpulan tugas, nilai, dan progres belajar kelas akan muncul di Beranda."
      />

      <View style={styles.spacer} />

      <Button title="Gabung Kelas" icon="arrow-forward" onPress={handleJoin} loading={submitting} style={styles.gap} />
      <Button
        title="Lewati, ke Beranda"
        variant="secondary"
        onPress={() => navigation.reset({ index: 0, routes: [{ name: ROUTES.SISWA_TABS }] })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', marginBottom: spacing.sm },
  title: { fontFamily: fonts.black, fontSize: fontSize.heading + 2, color: colors.text, textAlign: 'center' },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
    color: colors.textMuted,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  label: { fontFamily: fonts.bold, fontSize: fontSize.body, color: colors.text, marginBottom: spacing.sm },
  codeInput: {
    height: 64,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.lavenderBorder,
    borderRadius: radius.lg,
    backgroundColor: '#FBF9FF',
    textAlign: 'center',
    fontFamily: fonts.black,
    fontSize: fontSize.heading,
    letterSpacing: 6,
    color: colors.primaryDark,
  },
  codeInputFocused: { borderColor: colors.primary, backgroundColor: colors.white },
  codeInputError: { borderColor: colors.danger, backgroundColor: '#FFF7F9' },
  hint: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted, marginTop: spacing.sm },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.sm },
  error: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.danger },
  spacer: { flex: 1, minHeight: spacing.xl },
  gap: { marginBottom: spacing.sm },
});