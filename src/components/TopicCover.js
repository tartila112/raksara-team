// Sampul ilustrasi topik Pustaka (SVG, digambar sendiri tanpa gambar dari luar). Pemilik: PJ-1.
// Warna dipilih dari judul topik (selalu sama untuk topik yang sama). Gambar di tengah dipilih
// dari kata kunci judul/mapel: proses → roda gigi, memori → chip, jaringan → simpul jaringan,
// file → map berkas, keamanan → perisai, sistem operasi → monitor, selain itu → buku.
// Props: title, subject, height (default 110), radius (sudut atas), style.
import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

const PALETTES = [
  ['#9B7BFF', '#D07BF5'],
  ['#FF8FC7', '#FF6F9E'],
  ['#FFB36B', '#FF7E8A'],
  ['#7DB7FF', '#7C83FF'],
  ['#4FCFA3', '#3AAFC8'],
  ['#FFC85C', '#FF9A5C'],
];

const MOTIFS = [
  { name: 'gears', words: ['proses', 'penjadwalan', 'thread', 'cpu', 'sinkronisasi', 'deadlock'] },
  { name: 'chip', words: ['memori', 'memory', 'ram', 'virtual'] },
  { name: 'network', words: ['jaringan', 'osi', 'tcp', 'internet', 'network', 'protokol'] },
  { name: 'folder', words: ['file', 'berkas', 'penyimpanan', 'disk', 'direktori'] },
  { name: 'shield', words: ['keamanan', 'proteksi', 'security'] },
  { name: 'monitor', words: ['sistem operasi', 'pengenalan', 'komputer', 'os'] },
];

function hash(text) {
  let value = 0;
  for (let i = 0; i < text.length; i += 1) value = (value * 31 + text.charCodeAt(i)) % 9973;
  return value;
}

export function coverPalette(title = '') {
  return PALETTES[hash(String(title)) % PALETTES.length];
}

function motifFor(title = '', subject = '') {
  const text = `${title}`.toLowerCase();
  const found = MOTIFS.find((motif) => motif.words.some((word) => text.includes(word)));
  if (found) return found.name;
  const fallback = MOTIFS.find((motif) => motif.words.some((word) => `${subject}`.toLowerCase().includes(word)));
  return fallback?.name ?? 'book';
}

function Gear({ cx, cy, r, fill, hole }) {
  return (
    <G transform={`translate(${cx} ${cy})`}>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
        <Rect
          key={angle}
          x={-r * 0.22}
          y={-r * 1.28}
          width={r * 0.44}
          height={r * 0.5}
          rx={r * 0.1}
          fill={fill}
          transform={`rotate(${angle})`}
        />
      ))}
      <Circle r={r} fill={fill} />
      <Circle r={r * 0.4} fill={hole} />
    </G>
  );
}

function Motif({ name, ink }) {
  const white = '#FFFFFF';
  switch (name) {
    case 'gears':
      return (
        <>
          <Gear cx={128} cy={58} r={22} fill={white} hole={ink} />
          <Gear cx={164} cy={84} r={14} fill={white} hole={ink} />
        </>
      );
    case 'chip':
      return (
        <>
          {[0, 1, 2, 3].map((i) => (
            <G key={i}>
              <Rect x={122 + i * 11} y={22} width={5} height={12} rx={2} fill={white} />
              <Rect x={122 + i * 11} y={86} width={5} height={12} rx={2} fill={white} />
              <Rect x={104} y={40 + i * 11} width={12} height={5} rx={2} fill={white} />
              <Rect x={164} y={40 + i * 11} width={12} height={5} rx={2} fill={white} />
            </G>
          ))}
          <Rect x={114} y={32} width={52} height={56} rx={10} fill={white} />
          <Rect x={126} y={45} width={28} height={30} rx={6} fill={ink} opacity={0.85} />
        </>
      );
    case 'network':
      return (
        <>
          <Line x1={140} y1={60} x2={112} y2={34} stroke={white} strokeWidth={4} />
          <Line x1={140} y1={60} x2={172} y2={38} stroke={white} strokeWidth={4} />
          <Line x1={140} y1={60} x2={118} y2={92} stroke={white} strokeWidth={4} />
          <Line x1={140} y1={60} x2={170} y2={88} stroke={white} strokeWidth={4} />
          <Circle cx={140} cy={60} r={15} fill={white} />
          <Circle cx={140} cy={60} r={6} fill={ink} />
          <Circle cx={112} cy={34} r={9} fill={white} />
          <Circle cx={172} cy={38} r={9} fill={white} />
          <Circle cx={118} cy={92} r={9} fill={white} />
          <Circle cx={170} cy={88} r={9} fill={white} />
        </>
      );
    case 'folder':
      return (
        <>
          <Path
            d="M106 40 Q106 32 114 32 L134 32 L142 40 L170 40 Q178 40 178 48 L178 86 Q178 94 170 94 L114 94 Q106 94 106 86 Z"
            fill={white}
          />
          <Rect x={116} y={52} width={52} height={6} rx={3} fill={ink} opacity={0.5} />
          <Rect x={116} y={64} width={38} height={6} rx={3} fill={ink} opacity={0.35} />
          <Rect x={116} y={76} width={44} height={6} rx={3} fill={ink} opacity={0.25} />
        </>
      );
    case 'shield':
      return (
        <>
          <Path d="M142 24 L174 36 L174 60 Q174 86 142 100 Q110 86 110 60 L110 36 Z" fill={white} />
          <Rect x={130} y={56} width={24} height={20} rx={4} fill={ink} />
          <Path d="M135 56 L135 50 Q135 42 142 42 Q149 42 149 50 L149 56" stroke={ink} strokeWidth={4} fill="none" />
        </>
      );
    case 'monitor':
      return (
        <>
          <Rect x={104} y={28} width={76} height={52} rx={9} fill={white} />
          <Rect x={111} y={35} width={62} height={38} rx={5} fill={ink} opacity={0.85} />
          <Circle cx={118} cy={42} r={2.5} fill={white} />
          <Circle cx={125} cy={42} r={2.5} fill={white} opacity={0.7} />
          <Rect x={118} y={52} width={30} height={5} rx={2.5} fill={white} opacity={0.9} />
          <Rect x={118} y={61} width={20} height={5} rx={2.5} fill={white} opacity={0.6} />
          <Rect x={135} y={80} width={14} height={9} fill={white} />
          <Rect x={124} y={88} width={36} height={6} rx={3} fill={white} />
        </>
      );
    default:
      return (
        <>
          <Path d="M142 36 Q124 26 104 30 L104 90 Q124 86 142 96 Z" fill={white} />
          <Path d="M142 36 Q160 26 180 30 L180 90 Q160 86 142 96 Z" fill={white} opacity={0.85} />
          <Rect x={112} y={44} width={22} height={4} rx={2} fill={ink} opacity={0.4} />
          <Rect x={112} y={54} width={18} height={4} rx={2} fill={ink} opacity={0.3} />
          <Rect x={150} y={44} width={22} height={4} rx={2} fill={ink} opacity={0.4} />
          <Rect x={150} y={54} width={18} height={4} rx={2} fill={ink} opacity={0.3} />
        </>
      );
  }
}

// Bintang 4 sudut kecil untuk hiasan.
function Star({ x, y, s, opacity = 1 }) {
  return (
    <Path
      d={`M${x} ${y - s} Q${x + s * 0.18} ${y - s * 0.18} ${x + s} ${y} Q${x + s * 0.18} ${y + s * 0.18} ${x} ${y + s} Q${x - s * 0.18} ${y + s * 0.18} ${x - s} ${y} Q${x - s * 0.18} ${y - s * 0.18} ${x} ${y - s} Z`}
      fill="#FFFFFF"
      opacity={opacity}
    />
  );
}

export default function TopicCover({ title, subject, height = 110, radius = 0, style }) {
  const id = `cover${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [from, to] = coverPalette(title);
  const motif = motifFor(title, subject);

  return (
    <View style={[{ height, borderTopLeftRadius: radius, borderTopRightRadius: radius, overflow: 'hidden' }, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={from} />
            <Stop offset="1" stopColor={to} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={200} height={120} fill={`url(#${id})`} />
        <Circle cx={186} cy={-6} r={46} fill="#FFFFFF" opacity={0.16} />
        <Circle cx={18} cy={118} r={40} fill="#FFFFFF" opacity={0.12} />
        <Path d="M0 96 Q50 80 100 98 T200 92 L200 120 L0 120 Z" fill="#FFFFFF" opacity={0.14} />
        <Circle cx={40} cy={30} r={3} fill="#FFFFFF" opacity={0.6} />
        <Circle cx={60} cy={58} r={2} fill="#FFFFFF" opacity={0.5} />
        <Circle cx={84} cy={22} r={2.5} fill="#FFFFFF" opacity={0.45} />
        <Star x={30} y={70} s={7} opacity={0.85} />
        <Star x={92} y={48} s={5} opacity={0.7} />
        <Star x={188} y={64} s={5} opacity={0.75} />
        <Motif name={motif} ink={from} />
      </Svg>
    </View>
  );
}