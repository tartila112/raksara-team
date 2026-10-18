// Login — Tabel 2.1 no. 2 — masuk dengan NIS/NIP atau email dan kata sandi.
// Pemilik: PJ-1.
// route.params.role: 'siswa' | 'guru' (dari Pilih Peran / Pendaftaran Berhasil).
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { AppTextInput, Button, Illustration, Logo, Screen } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { signIn, signOut } from '../../services/auth';
import { colors, fontSize, radius, spacing } from '../../theme';

// "Ingat saya" menyimpan email/NIS/NIP terakhir supaya terisi otomatis.
const REMEMBER_KEY = 'raksara:login-identifier';

const COPY = {
  siswa: { tagline: 'Belajar, berkembang, dan raih masa depan bersama kami.', idLabel: 'NIS' },
  guru: { tagline: 'Kelola kelas, materi, tugas, dan presensi dengan mudah.', idLabel: 'NIP' },
};

function RoleTab({ label, active, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      style={[styles.tab, active && styles.tabActive]}
    >
      <Ionicons name="person-outline" size={16} color={active ? colors.background : colors.dark} />
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
    </Pressable>
  );
}

export default function LoginScreen({ navigation, route }) {
  const { setHoldAuthStack } = useAuth();
  const [role, setRole] = useState(route.params?.role ?? 'siswa');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const copy = COPY[role];

  useEffect(() => {
    AsyncStorage.getItem(REMEMBER_KEY)
      .then((saved) => {
        if (saved) {
          setIdentifier(saved);
          setRemember(true);
        }
      })
      .catch(() => {});
  }, []);

  async function handleLogin() {
    const nextErrors = {};
    if (!identifier.trim()) nextErrors.identifier = `Isi email atau ${copy.idLabel}.`;
    if (!password) nextErrors.password = 'Isi password.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    setHoldAuthStack(true);
    try {
      const profile = await signIn({ identifier, password });
      if (profile.role !== role) {
        await signOut();
        setErrors({
          form: `Akun ini terdaftar sebagai ${profile.role}. Pilih tab ${profile.role === 'guru' ? 'Guru' : 'Siswa'}.`,
        });
        return;
      }
      if (remember) await AsyncStorage.setItem(REMEMBER_KEY, identifier.trim()).catch(() => {});
      else await AsyncStorage.removeItem(REMEMBER_KEY).catch(() => {});
    } catch (error) {
      setErrors({ form: error.message });
    } finally {
      setSubmitting(false);
      // Melepas AuthStack: jika login berhasil, RootNavigator pindah ke tab siswa/guru.
      setHoldAuthStack(false);
    }
  }

  return (
    <Screen>
      <Logo style={styles.logo} />
      <Illustration variant={role} height={190} />

      <Text style={styles.title}>Selamat Datang di Raksara!</Text>
      <Text style={styles.tagline}>{copy.tagline}</Text>

      <View style={styles.tabs}>
        <RoleTab label="Siswa" active={role === 'siswa'} onPress={() => setRole('siswa')} />
        <View style={styles.tabGap} />
        <RoleTab label="Guru" active={role === 'guru'} onPress={() => setRole('guru')} />
      </View>

      <AppTextInput
        icon="mail-outline"
        placeholder={`Email atau ${copy.idLabel}`}
        value={identifier}
        onChangeText={setIdentifier}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        error={errors.identifier}
      />
      <AppTextInput
        icon="lock-closed-outline"
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secure
        error={errors.password}
        onSubmitEditing={handleLogin}
      />

      <View style={styles.row}>
        <Pressable
          style={styles.remember}
          onPress={() => setRemember((value) => !value)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: remember }}
        >
          <View style={[styles.checkbox, remember && styles.checkboxOn]}>
            {remember ? <Ionicons name="checkmark" size={12} color={colors.background} /> : null}
          </View>
          <Text style={styles.small}>Ingat saya</Text>
        </Pressable>
        <Pressable
          hitSlop={8}
          onPress={() =>
            Alert.alert('Lupa password', 'Hubungi guru atau admin sekolah untuk mengatur ulang password akunmu.')
          }
        >
          <Text style={styles.link}>Lupa password?</Text>
        </Pressable>
      </View>

      {errors.form ? <Text style={styles.formError}>{errors.form}</Text> : null}

      <Button title="Masuk" onPress={handleLogin} loading={submitting} />

      <View style={styles.footer}>
        <Text style={styles.small}>Belum punya akun? </Text>
        <Pressable
          hitSlop={8}
          onPress={() => navigation.navigate(role === 'siswa' ? ROUTES.DAFTAR_SISWA : ROUTES.DAFTAR_GURU)}
        >
          <Text style={[styles.small, styles.bold]}>Daftar</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: { alignSelf: 'center', marginBottom: spacing.md },
  title: {
    fontSize: fontSize.subtitle + 1,
    fontWeight: '700',
    color: colors.primaryDark,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  tagline: {
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  tabs: { flexDirection: 'row', marginBottom: spacing.lg },
  tabGap: { width: spacing.sm },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md - 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.lavenderBorder,
  },
  tabActive: { backgroundColor: colors.dark, borderColor: colors.dark },
  tabLabel: { fontSize: fontSize.body, fontWeight: '600', color: colors.dark },
  tabLabelActive: { color: colors.background },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  remember: { flexDirection: 'row', alignItems: 'center' },
  checkbox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: colors.primaryDark,
    marginRight: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: colors.primaryDark },
  small: { fontSize: fontSize.caption, color: colors.text },
  bold: { fontWeight: '700' },
  link: { fontSize: fontSize.caption, color: colors.primaryDark, fontWeight: '600' },
  formError: { color: colors.danger, fontSize: fontSize.caption, textAlign: 'center', marginBottom: spacing.md },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.md },
});
