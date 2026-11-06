// Pilih Peran — Tabel 2.1 no. 1 — memilih masuk sebagai siswa atau guru.
// Pemilik: PJ-1.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Screen } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { ROUTES } from '../../navigation/routes';
import { colors, fontSize, radius, spacing } from '../../theme';

function RoleCard({ icon, iconColor, title, subtitle, style, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, style, pressed && styles.pressed]}
    >
      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <View style={styles.cardText}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardSubtitle}>{subtitle}</Text>
      </View>
    </Pressable>
  );
}

export default function PilihPeranScreen({ navigation }) {
  const { startPreview } = useAuth();

  return (
    <Screen>
      <Text style={styles.title}>Pilih Peran</Text>

      <View style={[styles.card, styles.intro]}>
        <View style={styles.iconCircle}>
          <Ionicons name="book" size={20} color={colors.primary} />
        </View>
        <View style={styles.cardText}>
          <Text style={styles.cardTitle}>Belajar lebih terarah</Text>
          <Text style={styles.cardSubtitle}>Satu ruang belajar untuk siswa dan guru</Text>
        </View>
      </View>

      <Text style={styles.pill}>Pilih peran untuk melanjutkan</Text>

      <RoleCard
        icon="school"
        iconColor={colors.primary}
        title="Saya Siswa"
        subtitle="Gabung kelas dan akses materi"
        style={styles.siswa}
        onPress={() => navigation.navigate(ROUTES.LOGIN, { role: 'siswa' })}
      />
      <RoleCard
        icon="easel"
        iconColor={colors.warning}
        title="Saya Guru"
        subtitle="Kelola kelas, materi, tugas, dan presensi"
        style={styles.guru}
        onPress={() => navigation.navigate(ROUTES.LOGIN, { role: 'guru' })}
      />
      <RoleCard
        icon="library"
        iconColor={colors.violet}
        title="Pengelola Materi"
        subtitle="Unggah materi umum dan latihan soal untuk semua pengguna"
        style={styles.admin}
        onPress={() => navigation.navigate(ROUTES.LOGIN, { role: 'admin' })}
      />

      {!isSupabaseConfigured ? (
        <Text style={styles.warning}>.env belum diisi — login belum bisa dipakai. Lihat SETUP.md.</Text>
      ) : null}

      {__DEV__ ? (
        <View style={styles.devBox}>
          <Text style={styles.devTitle}>Mode pengembangan</Text>
          <Text style={styles.devText}>Lihat tampilan tanpa login. Tidak muncul di build rilis.</Text>
          <Button title="Pratinjau sebagai Siswa" variant="outline" style={styles.gap} onPress={() => startPreview('siswa')} />
          <Button title="Pratinjau sebagai Guru" variant="outline" style={styles.gap} onPress={() => startPreview('guru')} />
          <Button title="Pratinjau sebagai Pengelola Materi" variant="outline" onPress={() => startPreview('admin')} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: fontSize.heading + 2, fontWeight: '700', color: colors.text, marginBottom: spacing.xl },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    paddingVertical: spacing.md + 4,
    marginBottom: spacing.md,
  },
  pressed: { opacity: 0.7 },
  intro: { backgroundColor: colors.primarySoft, borderColor: colors.lavenderBorder },
  siswa: { backgroundColor: colors.mint, borderColor: colors.mintBorder },
  guru: { backgroundColor: colors.cream, borderColor: colors.creamBorder },
  admin: { backgroundColor: colors.lavender, borderColor: colors.lavenderBorder },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  cardText: { flex: 1 },
  cardTitle: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.text },
  cardSubtitle: { fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
  pill: {
    textAlign: 'center',
    fontSize: fontSize.caption + 1,
    color: colors.textMuted,
    backgroundColor: colors.lavender,
    borderRadius: radius.pill,
    paddingVertical: spacing.xs,
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  gap: { marginBottom: spacing.sm },
  warning: { color: colors.danger, fontSize: fontSize.caption, marginTop: spacing.sm, textAlign: 'center' },
  devBox: {
    marginTop: spacing.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  devTitle: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  devText: { fontSize: fontSize.caption, color: colors.textMuted, marginBottom: spacing.md },
});
