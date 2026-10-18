// Logo RAKSARA (ikon + tulisan). Pemilik: PJ-4.
// SEMENTARA: ikon "R" digambar dengan View. Ganti dengan ekspor logo dari Figma
// (mis. assets/logo.png lewat <Image>) setelah file-nya tersedia.
import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, radius } from '../theme';

export default function Logo({ style }) {
  return (
    <View style={[styles.row, style]}>
      <View style={styles.mark}>
        <Text style={styles.markText}>R</Text>
      </View>
      <Text style={styles.word}>Raksara</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  mark: {
    width: 26,
    height: 26,
    borderWidth: 2,
    borderColor: colors.primaryDark,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  markText: { color: colors.primaryDark, fontWeight: '800', fontSize: fontSize.body },
  word: { fontSize: fontSize.title, fontWeight: '600', color: colors.dark },
});
