// Kisi pintasan berikon (Jadwal, Pengumuman, Rekap, ...). Pemilik: PJ-1.
// items: [{ key, label, icon, tone, onPress }] — tone: nama di TONES (lavender, mint, cream, rose, sky, peach).
// columns: jumlah kolom (default 4).
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, radius, shadow, spacing } from '../theme';
import { TONES } from '../theme/tones';

export default function QuickActions({ items, columns = 4, style }) {
  return (
    <View style={[styles.grid, style]}>
      {items.map((item) => {
        const tone = TONES[item.tone] ?? TONES.lavender;
        return (
          <View key={item.key ?? item.label} style={{ width: `${100 / columns}%`, padding: spacing.xs }}>
            <Pressable
              onPress={item.onPress}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
            >
              <View style={[styles.icon, { backgroundColor: tone.bg }]}>
                <Ionicons name={item.icon} size={22} color={tone.ink} />
              </View>
              <Text style={styles.label} numberOfLines={2}>
                {item.label}
              </Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs },
  tile: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md - 2,
    paddingHorizontal: 2,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#F1ECFB',
    ...shadow.soft,
  },
  pressed: { transform: [{ scale: 0.95 }] },
  icon: { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.bold, fontSize: 11, color: colors.text, textAlign: 'center', marginTop: spacing.sm, lineHeight: 15 },
});