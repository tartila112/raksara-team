// Tombol profil bulat (inisial nama) di kanan atas header tab. Membuka layar Profil. Pemilik: PJ-1.
import { Pressable, StyleSheet, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../navigation/routes';
import { colors, fonts, gradients, radius } from '../theme';

// "Annisa Fitriani" → "AF"
function initials(name) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase();
}

export default function ProfileButton({ size = 38 }) {
  const navigation = useNavigation();
  const { profile } = useAuth();

  return (
    <Pressable
      onPress={() => navigation.navigate(ROUTES.PROFIL)}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Buka profil"
      style={({ pressed }) => pressed && styles.pressed}
    >
      <LinearGradient
        colors={gradients.violet}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.circle, { width: size, height: size }]}
      >
        <Text style={[styles.text, { fontSize: size * 0.38 }]}>{initials(profile?.full_name)}</Text>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.white,
  },
  text: { fontFamily: fonts.extrabold, color: colors.white },
  pressed: { transform: [{ scale: 0.92 }] },
});