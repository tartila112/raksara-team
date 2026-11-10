// Satu baris jadwal bergaya linimasa: jam di kiri, kartu pelajaran berwarna di kanan. Pemilik: PJ-1.
// start/end: '07:30:00' (kolom time). Jika jam sekarang di antara start–end, tampil "Sedang berlangsung".
// toneKey: teks penentu warna (mis. nama mapel), lihat toneFor di theme/tones.
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, fontSize, radius, shadow, spacing } from '../theme';
import { toneFor } from '../theme/tones';

const toMinutes = (time) => {
  if (!time) return null;
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};
const formatTime = (time) => (time ? time.slice(0, 5).replace(':', '.') : '');

export default function ScheduleItem({ start, end, title, meta, toneKey, isToday = true, last = false }) {
  const tone = toneFor(toneKey ?? title);
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const live = isToday && toMinutes(start) <= nowMinutes && nowMinutes < toMinutes(end);

  return (
    <View style={styles.row}>
      <View style={styles.timeCol}>
        <Text style={[styles.time, live && styles.timeLive]}>{formatTime(start)}</Text>
        <Text style={styles.timeEnd}>{formatTime(end)}</Text>
      </View>

      <View style={styles.rail}>
        <View style={[styles.dot, { backgroundColor: live ? colors.pink : tone.color }]} />
        {!last ? <View style={styles.line} /> : null}
      </View>

      <View style={[styles.card, { backgroundColor: tone.bg, borderColor: live ? colors.pink : tone.border }]}>
        {live ? (
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>Sedang berlangsung</Text>
          </View>
        ) : null}
        <Text style={[styles.title, { color: tone.ink }]} numberOfLines={1}>
          {title}
        </Text>
        {meta ? (
          <Text style={styles.meta} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch' },
  timeCol: { width: 48, paddingTop: spacing.md - 2 },
  time: { fontFamily: fonts.extrabold, fontSize: fontSize.body, color: colors.text },
  timeLive: { color: colors.pink },
  timeEnd: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted },
  rail: { width: 18, alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: spacing.md + 2, borderWidth: 2, borderColor: colors.white },
  line: { flex: 1, width: 2, backgroundColor: colors.lavenderBorder, marginTop: 2 },
  card: {
    flex: 1,
    marginLeft: spacing.xs,
    marginBottom: spacing.sm + 2,
    padding: spacing.md - 2,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    ...shadow.soft,
    shadowOpacity: 0.06,
  },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing.xs },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.pink },
  liveText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption - 1, color: colors.pink },
  title: { fontFamily: fonts.extrabold, fontSize: fontSize.body },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.caption, color: colors.textMuted, marginTop: 2 },
});