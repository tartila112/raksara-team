// Ilustrasi besar di layar Login & Daftar, ekspor dari Figma. Pemilik: PJ-4.
// variant: 'siswa' | 'guru'. Lebar mengikuti layar; tinggi mengikuti rasio gambar.
// Layar Daftar sementara memakai ilustrasi Login sampai ilustrasi Daftar diekspor.
import { Image, StyleSheet } from 'react-native';

const ILLUSTRATIONS = {
  siswa: { source: require('../../assets/illustrations/login-siswa.png'), aspectRatio: 390 / 179 },
  guru: { source: require('../../assets/illustrations/login-guru.png'), aspectRatio: 390 / 181 },
};

export default function Illustration({ variant = 'siswa', style }) {
  const illustration = ILLUSTRATIONS[variant];
  return (
    <Image
      source={illustration.source}
      style={[styles.image, { aspectRatio: illustration.aspectRatio }, style]}
      resizeMode="contain"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

const styles = StyleSheet.create({
  image: { width: '100%', height: undefined },
});
