// Lingkaran inisial nama (mis. "AF"), warnanya tetap untuk nama yang sama. Pemilik: PJ-1.
import { StyleSheet, Text, View } from 'react-native';
import { fonts } from '../theme';
import { toneFor } from '../theme/tones';

// "Annisa Fitriani" → "AF"
export function initials(name) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase();
}

export default function Avatar({ name, size = 40, style }) {
  const tone = toneFor(name);
  return (
    <View
      style={[styles.circle, { width: size, height: size, backgroundColor: tone.bg, borderColor: tone.border }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text style={[styles.text, { fontSize: size * 0.36, color: tone.ink }]}>{initials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { borderRadius: 999, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: fonts.extrabold },
});