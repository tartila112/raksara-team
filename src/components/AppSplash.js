// Splash animasi saat aplikasi dibuka: Raksa memantul masuk, tulisan RAKSARA muncul, lalu memudar.
// Pemilik: PJ-1. Dipasang di App.js sebagai lapisan di atas aplikasi, jadi data (login, profil)
// tetap dimuat di belakangnya selama animasi berjalan.
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, fontSize, gradients, spacing } from '../theme';
import Mascot from './Mascot';
import { Wordmark } from './Logo';
import Sparkle from './Sparkle';

export default function AppSplash({ onFinish }) {
  const [pop] = useState(() => new Animated.Value(0));
  const [text] = useState(() => new Animated.Value(0));
  const [fade] = useState(() => new Animated.Value(1));

  useEffect(() => {
    Animated.sequence([
      Animated.spring(pop, { toValue: 1, friction: 4, tension: 60, useNativeDriver: true }),
      Animated.timing(text, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.delay(450),
      Animated.timing(fade, { toValue: 0, duration: 350, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start(() => onFinish?.());
  }, [pop, text, fade, onFinish]);

  const mascotStyle = {
    opacity: pop.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
    transform: [
      { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) },
      { rotate: pop.interpolate({ inputRange: [0, 1], outputRange: ['-12deg', '0deg'] }) },
    ],
  };
  const textStyle = {
    opacity: text,
    transform: [{ translateY: text.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
  };

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]}>
      <LinearGradient colors={gradients.canvas} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.wrapper}>
        <Animated.View style={mascotStyle}>
          <Mascot size={150} mood="happy" />
        </Animated.View>
        <Animated.View style={[styles.textWrap, textStyle]}>
          <Wordmark size={34} />
          <View style={styles.taglineRow}>
            <Sparkle size={12} color={colors.pink} twinkle />
            <Text style={styles.tagline}>Belajar seru, kapan saja</Text>
            <Sparkle size={12} color={colors.orange} twinkle />
          </View>
        </Animated.View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  textWrap: { alignItems: 'center', marginTop: spacing.md },
  taglineRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs },
  tagline: { fontFamily: fonts.semibold, fontSize: fontSize.body, color: colors.textMuted },
});