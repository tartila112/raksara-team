// Tata letak bersama layar "berhasil" (Pendaftaran Berhasil & Login Berhasil). Pemilik: PJ-1.
// Raksa merayakan dengan konfeti kecil, lalu kartu centang muncul memantul.
// showLogo: tidak dipakai lagi (dibiarkan supaya pemanggil lama tetap jalan).
import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Button, Mascot, Screen, Sparkle } from '../../components';
import { colors, fonts, fontSize, radius, shadow, spacing } from '../../theme';

// Titik-titik konfeti di sekitar maskot: [kiri %, atas %, ukuran, warna]
const CONFETTI = [
  ['12%', '18%', 10, colors.pink],
  ['80%', '12%', 8, colors.orange],
  ['88%', '58%', 10, colors.primary],
  ['6%', '66%', 8, '#FFC24B'],
  ['24%', '88%', 6, colors.success],
  ['70%', '90%', 7, colors.pink],
];

export default function BerhasilLayout({ title, subtitle, cardText, body, buttonTitle, onPress }) {
  const [pop] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 70, delay: 150, useNativeDriver: true }).start();
  }, [pop]);

  const popStyle = {
    opacity: pop,
    transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
  };

  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.hero}>
        {CONFETTI.map(([left, top, size, color]) => (
          <View
            key={`${left}-${top}`}
            style={[styles.dot, { left, top, width: size, height: size, backgroundColor: color }]}
          />
        ))}
        <Sparkle size={18} color="#FFC24B" twinkle style={styles.sparkleLeft} />
        <Sparkle size={14} color={colors.pink} twinkle style={styles.sparkleRight} />
        <Mascot size={160} mood="celebrate" />
      </View>

      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>

      <Animated.View style={[styles.card, popStyle]}>
        <LinearGradient
          colors={['#3ED39A', colors.success]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.check}
        >
          <Ionicons name="checkmark" size={26} color={colors.white} />
        </LinearGradient>
        <Text style={styles.cardText}>{cardText}</Text>
      </Animated.View>

      <Text style={styles.body}>{body}</Text>

      <View style={styles.spacer} />
      <Button title={buttonTitle} icon="arrow-forward" onPress={onPress} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.xl },
  hero: { height: 200, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  dot: { position: 'absolute', borderRadius: radius.pill, opacity: 0.85 },
  sparkleLeft: { position: 'absolute', left: '22%', top: '6%' },
  sparkleRight: { position: 'absolute', right: '18%', top: '34%' },

  title: { fontFamily: fonts.black, fontSize: fontSize.heading + 2, color: colors.text, textAlign: 'center' },
  subtitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.subtitle,
    color: colors.primaryDark,
    textAlign: 'center',
    marginTop: spacing.xs,
  },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.mintBorder,
    backgroundColor: colors.white,
    ...shadow.soft,
  },
  check: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  cardText: { flex: 1, fontFamily: fonts.extrabold, fontSize: fontSize.body + 1, color: colors.text },

  body: {
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
    color: colors.textMuted,
    lineHeight: 22,
    textAlign: 'center',
    marginHorizontal: spacing.sm,
  },
  spacer: { flex: 1, minHeight: spacing.xl },
});