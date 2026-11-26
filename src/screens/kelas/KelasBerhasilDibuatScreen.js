// Kelas Berhasil Dibuat — Menampilkan kode kelas untuk dibagikan ke siswa (langkah 2 dari 2).
// Pemilik: PJ-1.
// route.params: { kelas } — baris classes hasil createClass().
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Button, InfoBox, Mascot, Screen, StepHeader } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { colors, fonts, fontSize, gradients, radius, shadow, spacing } from '../../theme';
import { shareText } from '../../lib/share';

export default function KelasBerhasilDibuatScreen({ navigation, route }) {
  const { kelas } = route.params;
  const [error, setError] = useState(null);
  // academic_year tersimpan '2026/2027 · Ganjil'; yang ditampilkan cukup tahunnya.
  const year = kelas.academic_year?.split(' · ')[0];

  async function shareCode() {
    try {
      await shareText(`Gabung ke kelas ${kelas.name} (${kelas.subject}) di RAKSARA dengan kode: ${kelas.class_code}`);
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <Screen>
      <StepHeader done />

      <View style={styles.hero}>
        <Mascot size={130} mood="celebrate" />
      </View>
      <Text style={styles.title}>Kelas Berhasil Dibuat!</Text>
      <Text style={styles.subtitle}>Bagikan kode kelas berikut agar siswa bisa bergabung setelah login.</Text>

      <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <Text style={styles.className}>{kelas.name}</Text>
        <Text style={styles.meta}>{[kelas.subject, year && `Tahun ajaran ${year}`].filter(Boolean).join(' · ')}</Text>

        <View style={styles.codeBox}>
          <Text style={styles.codeLabel}>KODE KELAS</Text>
          {/* selectable: tekan lama untuk menyalin kode */}
          <Text style={styles.code} selectable>
            {kelas.class_code}
          </Text>
        </View>

        <Pressable
          onPress={shareCode}
          style={({ pressed }) => [styles.shareButton, pressed && styles.pressed]}
          accessibilityRole="button"
        >
          <Ionicons name="share-social" size={16} color={colors.primaryDark} />
          <Text style={styles.shareText}>Bagikan kode ke siswa</Text>
        </Pressable>
      </LinearGradient>

      {error ? <InfoBox tone="rose" message={error} style={styles.gap} /> : null}

      <InfoBox
        tone="cream"
        title="Cara siswa bergabung"
        message={`Siswa memasukkan kode ${kelas.class_code} di halaman Gabung Kelas setelah login.`}
      />

      <View style={styles.spacer} />

      <Button
        title="Masuk ke Beranda"
        icon="arrow-forward"
        onPress={() => navigation.reset({ index: 0, routes: [{ name: ROUTES.GURU_TABS }] })}
      />
      <Text style={styles.footnote}>Kelas lain bisa dibuat dari tab Kelas.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center' },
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
  gap: { marginBottom: spacing.md },
  pressed: { opacity: 0.85 },
  card: { borderRadius: radius.xl, padding: spacing.lg, marginBottom: spacing.md, ...shadow.strong },
  className: { fontFamily: fonts.black, fontSize: fontSize.title + 2, color: colors.white },
  meta: { fontFamily: fonts.semibold, fontSize: fontSize.caption + 1, color: 'rgba(255,255,255,0.9)', marginTop: 2 },
  codeBox: {
    alignItems: 'center',
    marginTop: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.6)',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  codeLabel: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, color: 'rgba(255,255,255,0.9)', letterSpacing: 1 },
  code: { fontFamily: fonts.black, fontSize: fontSize.display, color: colors.white, letterSpacing: 6, marginTop: 2 },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingVertical: spacing.sm + 4,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
  },
  shareText: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.primaryDark },
  spacer: { flex: 1, minHeight: spacing.xl },
  footnote: {
    fontFamily: fonts.regular,
    fontSize: fontSize.caption,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.md,
  },
});