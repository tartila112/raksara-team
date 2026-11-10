// Tampilan memuat satu layar penuh: maskot Raksa melayang + titik-titik berdenyut. Pemilik: PJ-1.
// message opsional (default "Sebentar ya…").
import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, fontSize, gradients, spacing } from '../theme';
import Mascot from './Mascot';

function Dot({ delay }) {
  const [value] = useState(() => new Animated.Value(0.3));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(value, { toValue: 1, duration: 350, useNativeDriver: true }),
        Animated.timing(value, { toValue: 0.3, duration: 350, useNativeDriver: true }),
        Animated.delay(600 - delay),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [delay, value]);
  return <Animated.View style={[styles.dot, { opacity: value, transform: [{ scale: value }] }]} />;
}

export default function LoadingView({ message = 'Sebentar ya…' }) {
  return (
    <LinearGradient colors={gradients.canvas} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.wrapper}>
      <Mascot size={110} mood="think" />
      <View style={styles.dots}>
        <Dot delay={0} />
        <Dot delay={200} />
        <Dot delay={400} />
      </View>
      <Text style={styles.message}>{message}</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  dots: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.primary },
  message: { fontFamily: fonts.bold, fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.md },
});