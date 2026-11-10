// Logo RAKSARA: maskot Raksa + tulisan berwarna gradasi. Pemilik: PJ-1.
// variant: 'full' (maskot + tulisan) | 'mark' (maskot saja) | 'wordmark' (tulisan saja).
// width mengatur ukuran keseluruhan. animated: maskot melayang & berkedip (default false).
import { StyleSheet, Text, View } from 'react-native';
import { fonts } from '../theme';
import Mascot from './Mascot';

// Satu warna per huruf: ungu → pink → oranye.
const LETTERS = [
  ['R', '#7C5CFC'],
  ['A', '#9A5EF0'],
  ['K', '#B861E0'],
  ['S', '#D46BD0'],
  ['A', '#E875B0'],
  ['R', '#F78A8C'],
  ['A', '#FF9A6B'],
];

export function Wordmark({ size = 28, style }) {
  return (
    <Text style={[styles.word, { fontSize: size, letterSpacing: size * 0.04 }, style]} accessibilityLabel="Raksara">
      {LETTERS.map(([letter, color], index) => (
        <Text key={index} style={{ color }}>
          {letter}
        </Text>
      ))}
    </Text>
  );
}

export default function Logo({ variant = 'full', width = variant === 'mark' ? 40 : 160, animated = false, style }) {
  if (variant === 'mark') return <Mascot size={width} animated={animated} style={style} />;
  if (variant === 'wordmark') return <Wordmark size={width * 0.18} style={style} />;

  const markSize = width * 0.26;
  return (
    <View style={[styles.row, style]} accessibilityRole="image" accessibilityLabel="Raksara">
      <Mascot size={markSize} animated={animated} />
      <Wordmark size={width * 0.16} style={{ marginLeft: width * 0.03 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  word: { fontFamily: fonts.black },
});