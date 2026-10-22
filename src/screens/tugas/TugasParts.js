// Potongan tampilan yang dipakai berulang di layar modul tugas (sesuai mockup Figma).
// Pemilik: PJ-2.
import { StyleSheet, Text, View } from 'react-native';
import { formatNumber } from '../../services/tugas';
import { colors, fontSize, radius, spacing } from '../../theme';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

// ISO → '14 Okt, 23.59' (zona waktu HP), seperti di mockup.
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
  cream: { backgroundColor: colors.cream, borderColor: colors.creamBorder, color: '#7A5A12' },
  lavender: { backgroundColor: colors.lavender, borderColor: colors.lavenderBorder, color: colors.primaryDark },
  mint: { backgroundColor: colors.mint, borderColor: colors.mintBorder, color: colors.successDark },
  sky: { backgroundColor: colors.sky, borderColor: colors.sky, color: colors.skyText },
  rose: { backgroundColor: colors.rose, borderColor: colors.roseBorder, color: colors.danger },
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

// Kartu ungu muda: "TUGAS 02 / SISTEM OPERASI", judul, dan kotak nomor di kanan.
export function AssignmentHeaderCard({ assignment, number }) {
  const kind = assignment.type === 'latihan' ? 'LATIHAN' : 'TUGAS';
  return (
    <View style={styles.header}>
      <View style={styles.headerText}>
        <Text style={styles.eyebrow} numberOfLines={1}>
          {kind} {number ? formatNumber(number) : ''} / {(assignment.class?.subject ?? '').toUpperCase()}
        </Text>
        <Text style={styles.headerTitle}>{assignment.title}</Text>
      </View>
      {number ? (
        <View style={styles.numberBox}>
          <Text style={styles.numberText}>{formatNumber(number)}</Text>
        </View>
      ) : null}
    </View>
  );
}

// Dua pil setengah lebar di bawah kartu judul (tenggat/waktu kumpul + status).
export function InfoPills({ items }) {
  return (
    <View style={styles.pills}>
      {items.map((item) => {
        const tone = toneColors(item.tone);
        return (
          <View key={item.label} style={[styles.pill, { backgroundColor: tone.backgroundColor }]}>
            <Text style={[styles.pillText, { color: tone.color }]} numberOfLines={2}>
              {item.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

// Kartu dengan garis aksen ungu di kiri (Instruksi dari guru, Feedback dari guru).
export function AccentCard({ eyebrow, children, tone = 'cream', style }) {
  const palette = toneColors(tone);
  return (
    <View style={[styles.accent, { backgroundColor: palette.backgroundColor, borderColor: palette.borderColor }, style]}>
      <View style={styles.accentBar} />
      <View style={styles.accentBody}>
        {eyebrow ? <Text style={styles.accentEyebrow}>{eyebrow}</Text> : null}
        {typeof children === 'string' ? <Text style={styles.accentText}>{children}</Text> : children}
      </View>
    </View>
  );
}

export const tugasStyles = StyleSheet.create({
  eyebrow: { fontSize: fontSize.caption - 2, fontWeight: '700', color: colors.violet, letterSpacing: 0.3 },
  error: { color: colors.danger, fontSize: fontSize.caption, marginBottom: spacing.md },
  gap: { marginBottom: spacing.md },
});

const styles = StyleSheet.create({
  titleWrap: { marginBottom: spacing.lg },
  title: { fontSize: fontSize.heading + 2, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs, lineHeight: 20 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    padding: spacing.md + 2,
    paddingVertical: spacing.lg,
    marginBottom: spacing.sm + 2,
  },
  headerText: { flex: 1, paddingRight: spacing.sm },
  eyebrow: { fontSize: fontSize.caption - 2, fontWeight: '700', color: colors.violet, letterSpacing: 0.3 },
  headerTitle: { fontSize: fontSize.title, fontWeight: '700', color: colors.text, marginTop: spacing.sm },
  numberBox: {
    minWidth: 46,
    height: 46,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontSize: fontSize.caption - 1, fontWeight: '700', color: colors.violet },

  pills: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  pill: {
    flex: 1,
    minHeight: 36,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    justifyContent: 'center',
  },
  pillText: { fontSize: fontSize.caption - 1, fontWeight: '600' },

  accent: { flexDirection: 'row', borderWidth: 1, borderRadius: radius.lg, overflow: 'hidden', marginBottom: spacing.md },
  accentBar: { width: 3, backgroundColor: colors.violet, marginVertical: spacing.md },
  accentBody: { flex: 1, padding: spacing.md, paddingVertical: spacing.md + 2 },
  accentEyebrow: { fontSize: fontSize.caption - 2, fontWeight: '700', color: colors.violet, marginBottom: spacing.sm },
  accentText: { fontSize: fontSize.body, color: colors.text, lineHeight: 21 },
});
