// Tata letak bersama layar "berhasil" (Pendaftaran Berhasil & Login Berhasil), sesuai mockup Figma.
// Pemilik: PJ-1.
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Logo, Screen } from '../../components';
import { colors, fontSize, radius, spacing } from '../../theme';

// showLogo: mockup guru memakai logo di atas judul, mockup siswa tidak.
export default function BerhasilLayout({ title, subtitle, cardText, body, buttonTitle, onPress, showLogo = false }) {
  return (
    <Screen contentStyle={styles.content}>
      {showLogo ? <Logo style={styles.logo} /> : null}
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>

      <View style={styles.card}>
        <Ionicons name="checkmark-sharp" size={64} color={colors.successDark} />
        <Text style={styles.cardText}>{cardText}</Text>
      </View>

      <Text style={styles.body}>{body}</Text>

      <Button title={buttonTitle} onPress={onPress} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.xl + spacing.md },
  logo: { alignSelf: 'flex-start', marginBottom: spacing.md, marginTop: -spacing.lg },
  title: { fontSize: fontSize.heading + 2, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: fontSize.body, fontWeight: '700', color: colors.text, marginTop: spacing.lg },
  card: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    marginTop: spacing.xl + spacing.md,
    marginBottom: spacing.lg,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
    borderRadius: radius.lg,
  },
  cardText: { fontSize: fontSize.body, fontWeight: '700', color: colors.text, marginTop: spacing.xs },
  body: { fontSize: fontSize.body, color: colors.textMuted, lineHeight: 21, marginBottom: spacing.xl + spacing.sm },
});
