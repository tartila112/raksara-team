// Pendaftaran Berhasil — Konfirmasi akun berhasil dibuat, lalu tombol masuk.
// Pemilik: PJ-1.
// route.params: { role: 'siswa' | 'guru', needsConfirmation: boolean }
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Logo, Screen } from '../../components';
import { ROUTES } from '../../navigation/routes';
import { colors, fontSize, radius, spacing } from '../../theme';

export default function PendaftaranBerhasilScreen({ navigation, route }) {
  const role = route.params?.role ?? 'siswa';
  const needsConfirmation = route.params?.needsConfirmation ?? false;
  const roleLabel = role === 'siswa' ? 'siswa' : 'guru';
  const idLabel = role === 'siswa' ? 'NIS' : 'NIP';

  return (
    <Screen>
      <Logo style={styles.logo} />
      <Text style={styles.title}>Pendaftaran Berhasil</Text>
      <Text style={styles.subtitle}>Akun berhasil dibuat!</Text>

      <View style={styles.card}>
        <Ionicons name="checkmark-sharp" size={64} color={colors.successDark} />
        <Text style={styles.cardText}>Akun {roleLabel} siap digunakan</Text>
      </View>

      <Text style={styles.body}>
        {needsConfirmation
          ? `Kami mengirim link konfirmasi ke emailmu. Buka link tersebut, lalu masuk dengan ${idLabel}/email dan kata sandi.`
          : `Akun ${roleLabel} berhasil dibuat. Gunakan ${idLabel}/email dan kata sandi untuk masuk.`}
      </Text>

      <Button
        title={`Masuk sebagai ${role === 'siswa' ? 'Siswa' : 'Guru'}`}
        onPress={() =>
          navigation.reset({
            index: 1,
            routes: [{ name: ROUTES.PILIH_PERAN }, { name: ROUTES.LOGIN, params: { role } }],
          })
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: { alignSelf: 'flex-start', marginBottom: spacing.md },
  title: { fontSize: fontSize.heading + 2, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: fontSize.body, fontWeight: '700', color: colors.text, marginTop: spacing.md },
  card: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    marginTop: spacing.xl + spacing.md,
    marginBottom: spacing.lg,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    borderRadius: radius.lg,
  },
  cardText: { fontSize: fontSize.body, fontWeight: '700', color: colors.text, marginTop: spacing.xs },
  body: { fontSize: fontSize.body, color: colors.textMuted, lineHeight: 21, marginBottom: spacing.xl },
});
