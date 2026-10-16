// Profil — kelola profil: ubah nama, foto, dan keluar dari akun.
// Pemilik: PJ-1. Ganti isi layar dengan tampilan sesuai Figma.
import { StyleSheet, Text, View } from 'react-native';
import { Button, ScreenHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { colors, fontSize, spacing } from '../../theme';

export default function ProfilScreen() {
  const { profile, role, isPreview, signOut } = useAuth();

  return (
    <View style={styles.container}>
      <ScreenHeader title="Profil" subtitle="Penanggung jawab: PJ-1" />
      <Text style={styles.text}>Nama: {profile?.nama_lengkap ?? '-'}</Text>
      <Text style={styles.text}>
        Peran: {role ?? '-'}
        {isPreview ? ' (pratinjau)' : ''}
      </Text>
      <Button
        title={isPreview ? 'Keluar dari pratinjau' : 'Keluar'}
        variant="outline"
        style={styles.logout}
        onPress={signOut}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.lg, backgroundColor: colors.background },
  text: { fontSize: fontSize.body, color: colors.text, marginBottom: spacing.sm },
  logout: { marginTop: spacing.lg },
});
