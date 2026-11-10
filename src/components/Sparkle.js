// Ikon bintang kilau 4 sudut (SVG buatan sendiri, pengganti emoji). Pemilik: PJ-1.
// Props:
//   size     — ukuran dalam pt (default 16)
//   color    — warna isi (default kuning #FFC24B)
//   twinkle  — true: berkelip pelan (membesar-mengecil)
//   style    — gaya pembungkus
import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Path } from 'react-native-svg';

export default function Sparkle({ size = 16, color = '#FFC24B', twinkle = false, style }) {
  const [pulse] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!twinkle) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.7, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [twinkle, pulse]);

  return (
    <Animated.View style={[{ width: size, height: size, opacity: pulse, transform: [{ scale: pulse }] }, style]}>
      <Svg width={size} height={size} viewBox="0 0 32 32">
        <Path d="M16 2 L19.2 12.8 L30 16 L19.2 19.2 L16 30 L12.8 19.2 L2 16 L12.8 12.8 Z" fill={color} />
      </Svg>
    </Animated.View>
  );
}