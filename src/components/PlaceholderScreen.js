// Kerangka sementara untuk layar yang belum dikerjakan. Pemilik: PJ-1.
// Ganti isi layar dengan tampilan asli, lalu hapus pemakaian komponen ini.
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { colors, fonts, fontSize, radius, spacing } from '../theme';
import Button from './Button';
import Mascot from './Mascot';
import Screen from './Screen';

export default function PlaceholderScreen({ title, owner, description, links = [] }) {
  const navigation = useNavigation();

  return (
    <Screen edges={['bottom']} contentStyle={styles.content}>
      <Mascot size={120} mood="think" style={styles.mascot} />
      <Text style={styles.title}>{title}</Text>
      {owner ? (
        <View style={styles.owner}>
          <Text style={styles.ownerText}>Penanggung jawab: {owner}</Text>
        </View>
      ) : null}
      {description ? <Text style={styles.description}>{description}</Text> : null}
      <Text style={styles.note}>Layar ini sedang disiapkan.</Text>
      {links.map((link) => (
        <Button
          key={link.route}
          title={`Buka ${link.label}`}
          variant="secondary"
          icon="arrow-forward"
          style={styles.link}
          onPress={() => navigation.navigate(link.route, link.params)}
        />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'stretch', paddingTop: spacing.xl },
  mascot: { alignSelf: 'center' },
  title: { fontFamily: fonts.black, fontSize: fontSize.heading, color: colors.text, textAlign: 'center', marginTop: spacing.md },
  owner: {
    alignSelf: 'center',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
  },
  ownerText: { fontFamily: fonts.bold, fontSize: fontSize.caption, color: colors.primaryDark },
  description: {
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: spacing.md,
  },
  note: { fontFamily: fonts.semibold, fontSize: fontSize.caption, color: colors.textMuted, textAlign: 'center', marginTop: spacing.sm, marginBottom: spacing.lg },
  link: { marginBottom: spacing.sm },
});