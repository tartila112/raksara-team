// Kerangka sementara untuk layar yang belum dikerjakan.
// Ganti isi layar dengan tampilan asli, lalu hapus pemakaian komponen ini.
import { ScrollView, StyleSheet, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { colors, fontSize, spacing } from '../theme';
import Button from './Button';
import ScreenHeader from './ScreenHeader';

export default function PlaceholderScreen({ title, owner, description, links = [] }) {
  const navigation = useNavigation();

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ScreenHeader title={title} subtitle={owner ? `Penanggung jawab: ${owner}` : undefined} />
      {description ? <Text style={styles.description}>{description}</Text> : null}
      {links.map((link) => (
        <Button
          key={link.route}
          title={`Buka ${link.label}`}
          variant="outline"
          style={styles.link}
          onPress={() => navigation.navigate(link.route, link.params)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: spacing.lg, backgroundColor: colors.background },
  description: { fontSize: fontSize.body, color: colors.textMuted, marginBottom: spacing.lg, lineHeight: 20 },
  link: { marginBottom: spacing.sm },
});
