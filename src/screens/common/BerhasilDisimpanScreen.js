// Berhasil Disimpan — Tabel 2.1 no. 26 — konfirmasi setelah menyimpan.
// Pemilik: PJ-4 (tampilan baru: PJ-1).
// route.params (semua opsional):
//   { title, message, actionLabel, actionRoute, actionParams }
//   Tanpa actionRoute, tombol utama kembali ke layar sebelumnya.
import { StyleSheet, Text, View } from 'react-native';
import { Button, Mascot, Screen, Sparkle } from '../../components';
import { colors, fonts, fontSize, radius, spacing } from '../../theme';

export default function BerhasilDisimpanScreen({ navigation, route }) {
  const {
    title = 'Berhasil Disimpan',
    message = 'Datamu sudah tersimpan dengan aman.',
    actionLabel,
    actionRoute,
    actionParams,
  } = route.params ?? {};

  return (
    <Screen edges={['bottom']} contentStyle={styles.content}>
      <View style={styles.hero}>
        <View style={styles.glow} />
        <Sparkle size={20} color="#FFC24B" twinkle style={styles.sparkleA} />
        <Sparkle size={14} color={colors.pink} twinkle style={styles.sparkleB} />
        <Sparkle size={12} color={colors.primary} twinkle style={styles.sparkleC} />
        <Mascot size={160} mood="celebrate" />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>

      <View style={styles.spacer} />
      {actionRoute ? (
        <Button
          title={actionLabel ?? 'Lanjut'}
          icon="arrow-forward"
          onPress={() => navigation.navigate(actionRoute, actionParams)}
          style={styles.gap}
        />
      ) : null}
      <Button
        title={actionRoute ? 'Kembali' : actionLabel ?? 'Kembali'}
        variant={actionRoute ? 'secondary' : 'primary'}
        icon={actionRoute ? undefined : 'checkmark'}
        onPress={navigation.goBack}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.xl },
  gap: { marginBottom: spacing.sm + 2 },
  hero: { alignItems: 'center', justifyContent: 'center', height: 220 },
  glow: { position: 'absolute', width: 200, height: 200, borderRadius: radius.pill, backgroundColor: colors.lavender, opacity: 0.8 },
  sparkleA: { position: 'absolute', left: '20%', top: '12%' },
  sparkleB: { position: 'absolute', right: '20%', top: '30%' },
  sparkleC: { position: 'absolute', left: '26%', bottom: '14%' },
  title: { fontFamily: fonts.black, fontSize: fontSize.heading + 2, color: colors.text, textAlign: 'center', marginTop: spacing.md },
  message: {
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.lg,
  },
  spacer: { flex: 1, minHeight: spacing.xl },
});