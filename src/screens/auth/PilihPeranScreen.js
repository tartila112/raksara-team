// Pilih Peran — Tabel 2.1 no. 1 — halaman pertama: memilih masuk sebagai siswa, guru, atau pengelola.
// Pemilik: PJ-1.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { InfoBox, Mascot, RoleArt, Screen, Sparkle, Wordmark } from '../../components';
import { isSupabaseConfigured } from '../../lib/supabase';
import { ROUTES } from '../../navigation/routes';
import { colors, fonts, fontSize, radius, shadow, spacing } from '../../theme';

const ROLES = [
  { role: 'siswa', title: 'Saya Siswa', subtitle: 'Gabung kelas, pelajari materi, dan kerjakan tugas' },
  { role: 'guru', title: 'Saya Guru', subtitle: 'Kelola kelas, materi, tugas, dan presensi' },
  { role: 'admin', title: 'Pengelola Materi', subtitle: 'Unggah materi umum dan latihan soal untuk semua' },
];

function RoleCard({ role, title, subtitle, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <RoleArt variant={role} size={60} />
      <View style={styles.cardText}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardSubtitle}>{subtitle}</Text>
      </View>
      <View style={styles.chevron}>
        <Ionicons name="chevron-forward" size={18} color={colors.primary} />
      </View>
    </Pressable>
  );
}

export default function PilihPeranScreen({ navigation }) {
  return (
    <Screen contentStyle={styles.content}>
      <Wordmark size={22} style={styles.wordmark} />

      <View style={styles.hero}>
        <Mascot size={130} mood="wink" />
        <View style={styles.bubble}>
          <View style={styles.bubbleTail} />
          <Text style={styles.bubbleTitle}>Hai, aku Raksa!</Text>
          <Text style={styles.bubbleText}>Teman belajarmu di RAKSARA. Kamu masuk sebagai apa?</Text>
          <Sparkle size={14} color={colors.orange} twinkle style={styles.bubbleSparkle} />
        </View>
      </View>

      <Text style={styles.title}>Pilih peranmu</Text>
      <Text style={styles.subtitle}>Tampilan dan fitur menyesuaikan peran yang kamu pilih.</Text>

      {ROLES.map((item) => (
        <RoleCard key={item.role} {...item} onPress={() => navigation.navigate(ROUTES.LOGIN, { role: item.role })} />
      ))}

      {!isSupabaseConfigured ? (
        <InfoBox
          tone="rose"
          title="Koneksi belum diatur"
          message="File .env belum diisi, jadi login belum bisa dipakai. Lihat SETUP.md."
          style={styles.warning}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.md },
  wordmark: { alignSelf: 'center', marginBottom: spacing.lg },

  hero: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  bubble: {
    flex: 1,
    marginLeft: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    ...shadow.soft,
  },
  bubbleTail: {
    position: 'absolute',
    left: -6,
    top: 28,
    width: 14,
    height: 14,
    backgroundColor: colors.white,
    transform: [{ rotate: '45deg' }],
  },
  bubbleTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.subtitle, color: colors.primaryDark },
  bubbleText: { fontFamily: fonts.regular, fontSize: fontSize.caption + 1, color: colors.textMuted, marginTop: 2, lineHeight: 18 },
  bubbleSparkle: { position: 'absolute', right: spacing.sm, top: spacing.sm },

  title: { fontFamily: fonts.black, fontSize: fontSize.heading, color: colors.text },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
    color: colors.textMuted,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    marginBottom: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#F1ECFB',
    backgroundColor: colors.white,
    ...shadow.soft,
  },
  pressed: { transform: [{ scale: 0.98 }] },
  cardText: { flex: 1, marginHorizontal: spacing.md },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.subtitle, color: colors.text },
  cardSubtitle: { fontFamily: fonts.regular, fontSize: fontSize.caption + 1, color: colors.textMuted, marginTop: 2, lineHeight: 18 },
  chevron: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },

  warning: { marginTop: spacing.sm },
});