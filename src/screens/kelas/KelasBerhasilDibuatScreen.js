// Kelas Berhasil Dibuat — Menampilkan kode kelas untuk dibagikan ke siswa (langkah 2 dari 2).
// Pemilik: PJ-1.
// route.params: { kelas } — baris classes hasil createClass().
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { Button, InfoBox, Screen, StepHeader } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { colors, fontSize, radius, spacing } from '../../theme';

export default function KelasBerhasilDibuatScreen({ navigation, route }) {
  const { kelas } = route.params;
  const shareMessage = `Gabung ke kelas ${kelas.name} di RAKSARA dengan kode: ${kelas.class_code}`;

  return (
    <Screen>
      <StepHeader done />
      <Text style={styles.title}>Kelas Berhasil Dibuat!</Text>
      <Text style={styles.subtitle}>Bagikan kode kelas berikut kepada siswa agar mereka bisa bergabung setelah login.</Text>

      <View style={styles.card}>
        <View style={styles.band} />
        <View style={styles.cardBody}>
          <Text style={styles.eyebrow}>✓ KELAS BERHASIL DIBUAT</Text>
          <Text style={styles.className}>{kelas.name}</Text>
          <Text style={styles.meta}>
            {[kelas.subject, kelas.academic_year && `Tahun ajaran ${kelas.academic_year}`].filter(Boolean).join(' · ')}
          </Text>

          <Text style={styles.codeLabel}>KODE KELAS</Text>
          <Pressable
            style={styles.codeBox}
            onPress={() => Share.share({ message: shareMessage }).catch(() => {})}
            accessibilityRole="button"
            accessibilityLabel={`Bagikan kode kelas ${kelas.class_code}`}
          >
            <Text style={styles.code} selectable>
              {kelas.class_code}
            </Text>
          </Pressable>
          <Text style={styles.shareHint}>Ketuk kode untuk membagikan</Text>
        </View>
      </View>

      <InfoBox
        tone="cream"
        title="Bagikan kode ini ke siswa"
        message={`Siswa memasukkan kode ${kelas.class_code} pada halaman Gabung Kelas setelah login.`}
      />

      <View style={styles.spacer} />

      <Button
        title="Masuk ke Dashboard Guru"
        style={styles.pill}
        onPress={() => navigation.reset({ index: 0, routes: [{ name: ROUTES.GURU_TABS }] })}
      />
      <Text style={styles.footnote}>Kamu bisa membuat kelas lain dari area pengelolaan kelas.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: fontSize.heading + 2, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: fontSize.body, color: colors.textMuted, lineHeight: 20, marginTop: spacing.sm, marginBottom: spacing.lg },
  card: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  band: { height: 10, backgroundColor: colors.primaryDark },
  cardBody: { padding: spacing.md },
  eyebrow: { fontSize: fontSize.caption - 1, fontWeight: '700', color: colors.successDark },
  className: { fontSize: fontSize.title + 2, fontWeight: '700', color: colors.text, marginTop: spacing.md },
  meta: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs },
  codeLabel: { fontSize: fontSize.caption - 2, fontWeight: '700', color: colors.primaryDark, marginTop: spacing.lg },
  codeBox: {
    backgroundColor: colors.lavender,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  code: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text, letterSpacing: 2 },
  shareHint: { fontSize: fontSize.caption - 1, color: colors.textMuted, textAlign: 'center', marginTop: spacing.xs },
  spacer: { flex: 1, minHeight: spacing.xl },
  pill: { borderRadius: radius.pill },
  footnote: { fontSize: fontSize.caption - 1, color: colors.textMuted, marginTop: spacing.md },
});
