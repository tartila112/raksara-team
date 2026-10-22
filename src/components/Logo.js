// Logo RAKSARA dari Figma. Pemilik: PJ-4.
// variant: 'full' (ikon + tulisan Raksara) | 'mark' (ikon saja). width mengatur ukuran; tinggi mengikuti rasio.
import { Image, StyleSheet } from 'react-native';

const LOGOS = {
  full: { source: require('../../assets/logo.png'), aspectRatio: 137 / 39 },
  mark: { source: require('../../assets/logo-mark.png'), aspectRatio: 25 / 26 },
};

export default function Logo({ variant = 'full', width = variant === 'full' ? 136 : 26, style }) {
  const logo = LOGOS[variant];
  return (
    <Image
      source={logo.source}
      style={[styles.image, { width, aspectRatio: logo.aspectRatio }, style]}
      resizeMode="contain"
      accessibilityRole="image"
      accessibilityLabel="Raksara"
    />
  );
}

const styles = StyleSheet.create({
  image: { height: undefined },
});
