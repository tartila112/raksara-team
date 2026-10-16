// Pilih Peran — Tabel 2.1 no. 1 — memilih masuk sebagai siswa atau guru.
// Pemilik: PJ-1. Ganti isi layar dengan tampilan sesuai Figma.
import { StyleSheet, Text, View } from 'react-native';
import { Button, ScreenHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { ROUTES } from '../../navigation/routes';
import { colors, fontSize, spacing } from '../../theme';

export default function PilihPeranScreen({ navigation }) {
  const { startPreview } = useAuth();

  return (
    <View style={styles.container}>
      <ScreenHeader title="RAKSARA" subtitle="Pilih peran untuk melanjutkan" />

      <Button
        title="Saya Siswa"
        style={styles.gap}
        onPress={() => navigation.navigate(ROUTES.LOGIN, { role: 'siswa' })}
      />
      <Button
        title="Saya Guru"
        variant="outline"
        onPress={() => navigation.navigate(ROUTES.LOGIN, { role: 'guru' })}
      />

      {!isSupabaseConfigured ? (
        <Text style={styles.warning}>.env belum diisi — login belum bisa dipakai. Lihat SETUP.md.</Text>
      ) : null}

      {__DEV__ ? (
        <View style={styles.devBox}>
          <Text style={styles.devTitle}>Mode pengembangan</Text>
          <Text style={styles.devText}>Lihat tampilan tanpa login. Tidak muncul di build rilis.</Text>
          <Button title="Pratinjau sebagai Siswa" variant="outline" style={styles.gap} onPress={() => startPreview('siswa')} />
          <Button title="Pratinjau sebagai Guru" variant="outline" onPress={() => startPreview('guru')} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.lg, justifyContent: 'center', backgroundColor: colors.background },
  gap: { marginBottom: spacing.sm },
  warning: { color: colors.danger, fontSize: fontSize.caption, marginTop: spacing.md, textAlign: 'center' },
  devBox: {
    marginTop: spacing.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    borderRadius: 12,
  },
  devTitle: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  devText: { fontSize: fontSize.caption, color: colors.textMuted, marginBottom: spacing.md },
});
