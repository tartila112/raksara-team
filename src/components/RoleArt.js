// Ilustrasi peran (SVG buatan sendiri): topi wisuda (siswa), papan tulis (guru), tumpukan buku (admin).
// Pemilik: PJ-1. Dipakai di kartu Pilih Peran dan ilustrasi Login/Daftar.
// Props: variant 'siswa' | 'guru' | 'admin', size (default 64), style.
import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

const TILES = {
  siswa: ['#E9FBF2', '#C6EFD9'],
  guru: ['#FFF7E0', '#FFE2A6'],
  admin: ['#F3EEFF', '#DCCFFF'],
};

function Siswa() {
  return (
    <>
      <Path d="M22 50 L22 60 Q40 68 58 60 L58 50 Z" fill="#6B4FE0" />
      <Path d="M40 22 L70 36 L40 50 L10 36 Z" fill="#7C5CFC" />
      <Path d="M40 22 L70 36 L40 50 L10 36 Z" fill="#FFFFFF" opacity={0.12} />
      <Path d="M40 36 L62 40 L62 54" stroke="#FF6FB1" strokeWidth={3} fill="none" strokeLinecap="round" />
      <Circle cx={62} cy={57} r={4} fill="#FF6FB1" />
      <Circle cx={40} cy={36} r={3.4} fill="#FFC24B" />
    </>
  );
}

function Guru() {
  return (
    <>
      <Path d="M28 58 L22 70 M52 58 L58 70" stroke="#D9853B" strokeWidth={3.4} strokeLinecap="round" />
      <Rect x={14} y={16} width={52} height={42} rx={7} fill="#E89A4F" />
      <Rect x={18} y={20} width={44} height={34} rx={4} fill="#4B32C3" />
      <Path
        d="M24 30 Q30 26 36 30 M24 38 L44 38 M24 45 L38 45"
        stroke="#FFFFFF"
        strokeWidth={2.6}
        fill="none"
        strokeLinecap="round"
        opacity={0.9}
      />
      <Path d="M52 27 L53.6 31.4 L58 33 L53.6 34.6 L52 39 L50.4 34.6 L46 33 L50.4 31.4 Z" fill="#FFC24B" />
      <Rect x={44} y={54} width={12} height={3.4} rx={1.7} fill="#FFFFFF" />
    </>
  );
}

function Admin() {
  return (
    <>
      <Rect x={16} y={52} width={48} height={11} rx={3.5} fill="#FF6FB1" />
      <Rect x={16} y={56} width={48} height={2.6} fill="#FFFFFF" opacity={0.55} />
      <Rect x={20} y={41} width={42} height={11} rx={3.5} fill="#7C5CFC" />
      <Rect x={20} y={45} width={42} height={2.6} fill="#FFFFFF" opacity={0.45} />
      <Rect x={18} y={30} width={40} height={11} rx={3.5} fill="#FF9A5C" />
      <Rect x={18} y={34} width={40} height={2.6} fill="#FFFFFF" opacity={0.5} />
      <Path d="M58 12 L60.4 18.6 L67 21 L60.4 23.4 L58 30 L55.6 23.4 L49 21 L55.6 18.6 Z" fill="#FFC24B" />
    </>
  );
}

const DRAWINGS = { siswa: Siswa, guru: Guru, admin: Admin };

export default function RoleArt({ variant = 'siswa', size = 64, style }) {
  const [from, to] = TILES[variant] ?? TILES.siswa;
  const Drawing = DRAWINGS[variant] ?? Siswa;
  const gradientId = `roleTile${variant}${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <View style={[{ width: size, height: size }, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 80 80">
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={from} />
            <Stop offset="1" stopColor={to} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={80} height={80} rx={24} fill={`url(#${gradientId})`} />
        <Circle cx={64} cy={16} r={9} fill="#FFFFFF" opacity={0.55} />
        <Drawing />
      </Svg>
    </View>
  );
}