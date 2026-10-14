// Kartu konten (materi, tugas, ringkasan). Pemilik: PJ-4.
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '../theme';

export default function Card({ children, onPress, style }) {
  const Container = onPress ? Pressable : View;
  return (
    <Container onPress={onPress} style={[styles.card, style]}>
      {children}
    </Container>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
});
