// Potongan tampilan yang dipakai berulang di layar modul tugas. Pemilik: PJ-2 (tampilan baru: PJ-1).
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { formatNumber } from '../../services/tugas';
import { colors, fonts, fontSize, gradients, radius, shadow, spacing } from '../../theme';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

// ISO → '14 Okt, 23.59' (zona waktu HP).
export function formatShortDateTime(isoString) {
  if (!isoString) return '-';
  const date = new Date(isoString);
  const time = `${String(date.getHours()).padStart(2, '0')}.${String(date.getMinutes()).padStart(2, '0')}`;
  return `${date.getDate()} ${MONTHS[date.getMonth()]}, ${time}`;
}

// 88.00 → '88', 66.67 → '66,67'.
export function formatScore(value) {
  if (value === null || value === undefined) return '-';
  return Number(value).toLocaleString('id-ID', { maximumFractionDigits: 2 });
}

// Tampilan per status pengumpulan siswa. tone mengikuti token warna theme.
export const STATUS_META = {
  belum: { label: 'Belum dikumpulkan', tone: 'cream', icon: 'arrow-up' },
  menunggu: { label: 'Menunggu penilaian', tone: 'lavender', icon: 'time-outline' },
  dinilai: { label: 'Sudah dinilai', tone: 'mint', icon: 'checkmark' },
};

const TONE_COLORS = {
  cream: { backgroundColor: colors.cream, borderColor: colors.creamBorder, color: colors.creamText, accent: '#E0A000' },
  lavender: { backgroundColor: colors.lavender, borderColor: colors.lavenderBorder, color: colors.primaryDark, accent: colors.primary },
  mint: { backgroundColor: colors.mint, borderColor: colors.mintBorder, color: colors.successDark, accent: colors.success },
  sky: { backgroundColor: colors.sky, borderColor: colors.skyBorder, color: colors.skyText, accent: '#4A7BD9' },
  rose: { backgroundColor: colors.rose, borderColor: colors.roseBorder, color: '#C2306B', accent: colors.pink },
};

export function toneColors(tone) {
  return TONE_COLORS[tone] ?? TONE_COLORS.lavender;
}

// Judul besar di kiri atas layar (mis. "Detail Tugas").
export function ScreenTitle({ children, subtitle }) {
  return (
    <View style={styles.titleWrap}>
      <Text style={styles.title}>{children}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

// Kartu gradasi: "TUGAS 02 · SISTEM OPERASI", judul, dan kotak nomor di kanan.
export function AssignmentHeaderCard({ assignment, number }) {
  const isLatihan = assignment.type === 'latihan';
  const kind = isLatihan ? 'Latihan' : 'Tugas';
  return (
    <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
      <View style={[styles.circle, styles.circleBig]} />
      <View style={styles.headerText}>
        <View style={styles.kindPill}>
          <Ionicons name={isLatihan ? 'list' : 'document-text'} size={12} color={colors.white} />
          <Text style={styles.kindText} numberOfLines={1}>
            {[kind, number ? formatNumber(number) : null, assignment.class?.subject].filter(Boolean).join(' · ')}
          </Text>
        </View>
        <Text style={styles.headerTitle}>{assignment.title}</Text>
      </View>
      {number ? (
        <View style={styles.numberBox}>
          <Text style={styles.numberText}>{formatNumber(number)}</Text>
        </View>
      ) : null}
    </LinearGradient>
  );
}

// Pil setengah lebar di bawah kartu judul (tenggat/waktu kumpul + status).
// items: [{ label, tone, icon? }]
export function InfoPills({ items }) {
  return (
    <View style={styles.pills}>
      {items.map((item) => {
        const tone = toneColors(item.tone);
        return (
          <View key={item.label} style={[styles.pill, { backgroundColor: tone.backgroundColor, borderColor: tone.borderColor }]}>
            {item.icon ? <Ionicons name={item.icon} size={14} color={tone.color} /> : null}
            <Text style={[styles.pillText, { color: tone.color }]} numberOfLines={2}>
              {item.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

// Kartu putih dengan garis aksen berwarna di kiri (Instruksi dari guru, Feedback dari guru).
export function AccentCard({ eyebrow, children, tone = 'lavender', style }) {
  const palette = toneColors(tone);
  return (
    <View style={[styles.accent, style]}>
      <View style={[styles.accentBar, { backgroundColor: palette.accent }]} />
      <View style={styles.accentBody}>
        {eyebrow ? <Text style={[styles.accentEyebrow, { color: palette.color }]}>{eyebrow}</Text> : null}
        {typeof children === 'string' ? <Text style={styles.accentText}>{children}</Text> : children}
      </View>
    </View>
  );
}

export const tugasStyles = StyleSheet.create({
  eyebrow: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, color: colors.primary, letterSpacing: 0.3 },
  error: { fontFamily: fonts.semibold, color: colors.danger, fontSize: fontSize.caption, marginBottom: spacing.md },
  gap: { marginBottom: spacing.md },
});

const styles = StyleSheet.create({
  titleWrap: { marginBottom: spacing.lg },
  title: { fontFamily: fonts.black, fontSize: fontSize.heading + 2, color: colors.text },
  subtitle: { fontFamily: fonts.regular, fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs, lineHeight: 21 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.sm + 2,
    overflow: 'hidden',
    ...shadow.strong,
  },
  circle: { position: 'absolute', borderRadius: radius.pill, backgroundColor: '#FFFFFF' },
  circleBig: { width: 150, height: 150, right: -50, top: -60, opacity: 0.14 },
  headerText: { flex: 1, paddingRight: spacing.sm },
  kindPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  kindText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, color: colors.white },
  headerTitle: { fontFamily: fonts.black, fontSize: fontSize.title + 1, color: colors.white, marginTop: spacing.sm },
  numberBox: {
    minWidth: 48,
    height: 48,
    paddingHorizontal: spacing.sm,
    borderRadius: 16,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontFamily: fonts.black, fontSize: fontSize.body, color: colors.primary },

  pills: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  pill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.sm,
  },
  pillText: { flex: 1, fontFamily: fonts.bold, fontSize: fontSize.caption },

  accent: {
    flexDirection: 'row',
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginBottom: spacing.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#F1ECFB',
    ...shadow.soft,
  },
  accentBar: { width: 5 },
  accentBody: { flex: 1, padding: spacing.md, paddingVertical: spacing.md + 2 },
  accentEyebrow: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, letterSpacing: 0.3, marginBottom: spacing.sm },
  accentText: { fontFamily: fonts.regular, fontSize: fontSize.body, color: colors.text, lineHeight: 22 },
});