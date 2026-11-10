// Bagian atas Beranda: logo + tombol profil, lalu kartu sapaan bergradasi dengan maskot. Pemilik: PJ-1.
// Props: name, subtitle (opsional, default tanggal hari ini), mood maskot, children (isi tambahan
// di bawah sapaan, mis. chip ringkasan).
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, fontSize, gradients, radius, shadow, spacing } from '../theme';
import { Wordmark } from './Logo';
import Mascot from './Mascot';
import ProfileButton from './ProfileButton';
import Sparkle from './Sparkle';

export function greetingFor(now = new Date()) {
  const hour = now.getHours();
  if (hour < 11) return 'Selamat pagi';
  if (hour < 15) return 'Selamat siang';
  if (hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export function todayLabel(now = new Date()) {
  return now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export default function HomeHero({ name, subtitle, mood = 'happy', children }) {
  return (
    <View>
      <View style={styles.topBar}>
        <Wordmark size={20} />
        <ProfileButton />
      </View>

      <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <View style={[styles.circle, styles.circleBig]} />
        <View style={[styles.circle, styles.circleSmall]} />
        <Sparkle size={14} color="#FFFFFF" twinkle style={styles.sparkle} />

        <View style={styles.row}>
          <View style={styles.text}>
            <Text style={styles.greeting}>{greetingFor()},</Text>
            <Text style={styles.name} numberOfLines={1}>
              {name}
            </Text>
            <Text style={styles.subtitle} numberOfLines={2}>
              {subtitle ?? todayLabel()}
            </Text>
          </View>
          <Mascot size={96} mood={mood} />
        </View>
        {children ? <View style={styles.extra}>{children}</View> : null}
      </LinearGradient>
    </View>
  );
}

// Chip putih transparan untuk dipakai di dalam HomeHero (mis. "3 tugas menunggu").
export function HeroChip({ label }) {
  return (
    <View style={styles.chip}>
      <Text style={styles.chipText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  card: {
    borderRadius: radius.xl,
    padding: spacing.lg,
    paddingRight: spacing.md,
    overflow: 'hidden',
    ...shadow.strong,
  },
  circle: { position: 'absolute', borderRadius: radius.pill, backgroundColor: '#FFFFFF' },
  circleBig: { width: 160, height: 160, right: -50, top: -60, opacity: 0.14 },
  circleSmall: { width: 90, height: 90, left: -30, bottom: -40, opacity: 0.12 },
  sparkle: { position: 'absolute', right: 120, top: 18 },
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, paddingRight: spacing.sm },
  greeting: { fontFamily: fonts.semibold, fontSize: fontSize.body, color: 'rgba(255,255,255,0.9)' },
  name: { fontFamily: fonts.black, fontSize: fontSize.heading + 2, color: colors.white, marginTop: 2 },
  subtitle: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: 'rgba(255,255,255,0.85)', marginTop: spacing.xs },
  extra: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  chip: {
    paddingHorizontal: spacing.md - 4,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  chipText: { fontFamily: fonts.bold, fontSize: fontSize.caption, color: colors.white },
});