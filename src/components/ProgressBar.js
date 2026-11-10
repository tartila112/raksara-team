// Bilah progres bergradasi yang bergerak halus saat nilainya berubah. Pemilik: PJ-1.
// value: 0–1. height opsional (default 8).
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients, radius } from '../theme';

export default function ProgressBar({ value, height = 8, style }) {
  const clamped = Math.min(Math.max(value || 0, 0), 1);
  const [trackWidth, setTrackWidth] = useState(0);
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(progress, {
      toValue: clamped,
      duration: 600,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false, // lebar tidak bisa dianimasikan dengan native driver
    }).start();
  }, [clamped, progress]);

  const width = progress.interpolate({ inputRange: [0, 1], outputRange: [0, trackWidth] });

  return (
    <View
      style={[styles.track, { height }, style]}
      onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
    >
      <Animated.View style={[styles.fillWrap, { width }]}>
        <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.fill} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { backgroundColor: colors.lavender, borderRadius: radius.pill, overflow: 'hidden' },
  fillWrap: { height: '100%', borderRadius: radius.pill, overflow: 'hidden' },
  fill: { flex: 1 },
});