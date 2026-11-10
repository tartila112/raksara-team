// Ilustrasi besar di atas layar Login & Daftar: maskot Raksa + ilustrasi peran. Pemilik: PJ-1.
// Semua digambar dengan SVG (tanpa file gambar), jadi tajam di semua ukuran layar.
// Props: variant 'siswa' | 'guru' | 'admin', height (default 170), style.
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius } from '../theme';
import Mascot from './Mascot';
import RoleArt from './RoleArt';
import Sparkle from './Sparkle';

const SCENES = {
  siswa: { colors: ['#E6FAF0', '#EFE9FF'], mood: 'happy' },
  guru: { colors: ['#FFF4D9', '#FFE8F1'], mood: 'wink' },
  admin: { colors: ['#EFE9FF', '#FFE8F1'], mood: 'happy' },
};

export default function Illustration({ variant = 'siswa', height = 170, style }) {
  const scene = SCENES[variant] ?? SCENES.siswa;
  const artSize = Math.round(height * 0.38);

  return (
    <LinearGradient
      colors={scene.colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.wrapper, { height }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={[styles.blob, styles.blobLeft, { width: height * 0.7, height: height * 0.7 }]} />
      <View style={[styles.blob, styles.blobRight, { width: height * 0.5, height: height * 0.5 }]} />

      <Sparkle size={14} color={colors.pink} twinkle style={styles.sparkleOne} />
      <Sparkle size={10} color={colors.orange} twinkle style={styles.sparkleTwo} />

      <Mascot size={height * 0.78} mood={scene.mood} />
      <RoleArt variant={variant} size={artSize} style={[styles.art, { transform: [{ rotate: '10deg' }] }]} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'hidden',
    paddingBottom: 4,
  },
  blob: { position: 'absolute', borderRadius: radius.pill, backgroundColor: '#FFFFFF', opacity: 0.45 },
  blobLeft: { left: -30, top: -30 },
  blobRight: { right: -20, bottom: -30 },
  sparkleOne: { position: 'absolute', left: '18%', top: '22%' },
  sparkleTwo: { position: 'absolute', left: '26%', bottom: '24%' },
  art: { position: 'absolute', right: '12%', top: '16%' },
});