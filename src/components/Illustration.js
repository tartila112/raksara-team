// Ilustrasi besar di layar Login & Daftar. Pemilik: PJ-4.
// SEMENTARA: kotak ungu muda + ikon. Setelah ilustrasi Figma diekspor (PNG), simpan sebagai
// assets/illustrations/<variant>.png lalu ganti isi komponen ini dengan <Image source={...} />.
// variant: 'siswa' | 'guru'
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme';

const ICONS = { siswa: 'school-outline', guru: 'easel-outline' };

export default function Illustration({ variant = 'siswa', height = 180, style }) {
  return (
    <View style={[styles.box, { height }, style]}>
      <Ionicons name={ICONS[variant]} size={height * 0.45} color={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lavender,
    borderRadius: radius.lg,
  },
});
