// Maskot RAKSARA bernama "Raksa": makhluk buku ungu yang memegang buku terbuka. Pemilik: PJ-1.
// Digambar dengan react-native-svg (tajam di semua ukuran). Animasi memakai Animated bawaan.
//
// Props:
//   size     — lebar & tinggi dalam pt (default 120)
//   mood     — 'happy' | 'wink' | 'celebrate' | 'sad' | 'think'
//   animated — true: melayang naik-turun & berkedip (default true)
//   style    — gaya pembungkus
import { useEffect, useId, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

const INK = '#2A2350';

function Eyes({ mood, blink }) {
  if (mood === 'celebrate') {
    return (
      <>
        <Path d="M67 104 Q78 92 89 104" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
        <Path d="M111 104 Q122 92 133 104" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
      </>
    );
  }
  const closedRight = <Path d="M111 101 Q122 110 133 101" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />;
  if (blink) {
    return (
      <>
        <Path d="M67 101 Q78 110 89 101" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
        {closedRight}
      </>
    );
  }
  return (
    <>
      <Ellipse cx={78} cy={100} rx={11} ry={14} fill={INK} />
      <Circle cx={82} cy={94} r={4.2} fill="#FFFFFF" />
      <Circle cx={75} cy={106} r={2} fill="#FFFFFF" opacity={0.8} />
      {mood === 'wink' ? (
        closedRight
      ) : (
        <>
          <Ellipse cx={122} cy={100} rx={11} ry={14} fill={INK} />
          <Circle cx={126} cy={94} r={4.2} fill="#FFFFFF" />
          <Circle cx={119} cy={106} r={2} fill="#FFFFFF" opacity={0.8} />
        </>
      )}
    </>
  );
}

function Mouth({ mood }) {
  if (mood === 'celebrate') {
    return (
      <>
        <Path d="M86 118 Q100 142 114 118 Z" fill={INK} />
        <Path d="M93 128 Q100 136 107 128 Q100 124 93 128 Z" fill="#FF6FB1" />
      </>
    );
  }
  if (mood === 'sad') {
    return <Path d="M90 128 Q100 119 110 128" stroke={INK} strokeWidth={4.5} fill="none" strokeLinecap="round" />;
  }
  if (mood === 'think') return <Ellipse cx={104} cy={125} rx={5} ry={4} fill={INK} />;
  return <Path d="M89 121 Q100 132 111 121" stroke={INK} strokeWidth={4.5} fill="none" strokeLinecap="round" />;
}

export default function Mascot({ size = 120, mood = 'happy', animated = true, style }) {
  // useState(() => ...) membuat nilai animasi sekali saja (pengganti useRef(...).current).
  const [float] = useState(() => new Animated.Value(0));
  const [blink, setBlink] = useState(false);
  // Id gradasi unik per maskot, supaya beberapa maskot di layar berbeda tidak saling bentrok.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const bodyFill = `url(#raksaBody${uid})`;

  // Melayang naik-turun pelan.
  useEffect(() => {
    if (!animated) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [animated, float]);

  // Berkedip setiap ±3,5 detik.
  useEffect(() => {
    if (!animated || mood === 'celebrate' || mood === 'wink') return undefined;
    let closeTimer;
    const interval = setInterval(() => {
      setBlink(true);
      closeTimer = setTimeout(() => setBlink(false), 140);
    }, 3500);
    return () => {
      clearInterval(interval);
      clearTimeout(closeTimer);
    };
  }, [animated, mood]);

  const translateY = float.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.05] });
  const celebrate = mood === 'celebrate';

  return (
    <View style={[{ width: size, height: size }, style]} accessibilityRole="image" accessibilityLabel="Maskot Raksa">
      <Animated.View style={{ transform: [{ translateY }] }}>
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Defs>
            <LinearGradient id={`raksaBody${uid}`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#B49BFF" />
              <Stop offset="0.55" stopColor="#8B6BFA" />
              <Stop offset="1" stopColor="#7C5CFC" />
            </LinearGradient>
            <LinearGradient id={`raksaPage${uid}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" />
              <Stop offset="1" stopColor="#F1ECFF" />
            </LinearGradient>
          </Defs>

          {/* bayangan, kilau bintang */}
          <Ellipse cx={100} cy={186} rx={54} ry={8} fill="#7C5CFC" opacity={0.15} />
          <Path d="M150 24 L154 36 L166 40 L154 44 L150 56 L146 44 L134 40 L146 36 Z" fill="#FFC24B" />
          <Circle cx={40} cy={44} r={5} fill="#FF9A6B" />

          {/* tangan terangkat saat merayakan */}
          {celebrate ? (
            <>
              <Ellipse cx={34} cy={86} rx={9} ry={15} fill={bodyFill} transform="rotate(-30 34 86)" />
              <Ellipse cx={166} cy={86} rx={9} ry={15} fill={bodyFill} transform="rotate(30 166 86)" />
            </>
          ) : null}

          {/* badan, pita pembatas buku, kilau */}
          <Rect x={32} y={44} width={136} height={136} rx={54} fill={bodyFill} />
          <Path d="M120 44 L120 80 L129 72 L138 80 L138 44 Z" fill="#FF6FB1" />
          <Ellipse cx={64} cy={70} rx={15} ry={8} fill="#FFFFFF" opacity={0.35} transform="rotate(-30 64 70)" />

          {/* wajah */}
          <Eyes mood={mood} blink={blink} />
          <Ellipse cx={60} cy={120} rx={10} ry={6} fill="#FF8FB8" opacity={0.75} />
          <Ellipse cx={140} cy={120} rx={10} ry={6} fill="#FF8FB8" opacity={0.75} />
          <Mouth mood={mood} />

          {/* buku terbuka */}
          <Path
            d="M48 150 Q74 141 100 150 Q126 141 152 150 L152 180 Q126 171 100 180 Q74 171 48 180 Z"
            fill="#FF6FB1"
          />
          <Path d="M53 149 Q76 141 100 149 L100 175 Q76 167 53 174 Z" fill={`url(#raksaPage${uid})`} />
          <Path d="M147 149 Q124 141 100 149 L100 175 Q124 167 147 174 Z" fill={`url(#raksaPage${uid})`} />
          <Path
            d="M62 155 Q76 151 90 155 M62 162 Q76 158 90 162 M110 155 Q124 151 138 155 M110 162 Q124 158 138 162"
            stroke="#DED3FF"
            strokeWidth={2.4}
            fill="none"
            strokeLinecap="round"
          />
          {!celebrate ? (
            <>
              <Ellipse cx={52} cy={160} rx={10} ry={9} fill="#8B6BFA" />
              <Ellipse cx={148} cy={160} rx={10} ry={9} fill="#8B6BFA" />
            </>
          ) : null}
        </Svg>
      </Animated.View>
    </View>
  );
}