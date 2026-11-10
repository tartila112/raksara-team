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
  siswa: { tagline: 'Belajar, berkembang, dan raih masa\ndepan bersama kami.', idLabel: 'NIS' },
  guru: { tagline: 'Kelola kelas, materi, tugas, dan presensi dengan mudah.', idLabel: 'NIP' },
  // Pengelola Materi: akun dibuat tim (bukan lewat Daftar), masuk dengan email saja.
  admin: { tagline: 'Kelola Pustaka Materi untuk semua pengguna Raksara.', idLabel: null },
};

// Warna per peran sesuai mockup: siswa bergaris lavender, guru bergaris navy.
const ACCENT = {
  siswa: { active: '#000000', outline: colors.lavenderBorder },
  guru: { active: colors.dark, outline: colors.dark },
  admin: { active: colors.dark, outline: colors.dark },
};

const ROLE_NAMES = { siswa: 'Siswa', guru: 'Guru', admin: 'Pengelola Materi' };

function RoleTab({ label, active, accent, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      style={[
        styles.tab,
        { borderColor: accent.outline },
        active && { backgroundColor: accent.active, borderColor: accent.active },
      ]}
    >
      <Ionicons name="person-outline" size={16} color={active ? colors.background : colors.dark} />
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
    </Pressable>
  );
}

export default function LoginScreen({ navigation, route }) {
  const { setHoldAuthStack, setJustSignedIn } = useAuth();
  const [role, setRole] = useState(route.params?.role ?? 'siswa');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const copy = COPY[role];
  const accent = ACCENT[role];
  const isAdmin = role === 'admin';
  const otherRole = role === 'siswa' ? 'guru' : 'siswa';
  const roleName = (value) => ROLE_NAMES[value];
  const identifierLabel = copy.idLabel ? `Email atau ${copy.idLabel}` : 'Email';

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
    if (!identifier.trim()) nextErrors.identifier = copy.idLabel ? `Isi email atau ${copy.idLabel}.` : 'Isi email.';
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
          form:
            profile.role === 'admin'
              ? 'Akun ini adalah akun Pengelola Materi. Kembali ke Pilih Peran, lalu pilih "Pengelola Materi".'
              : isAdmin
                ? 'Akun ini bukan akun Pengelola Materi.'
                : `Akun ini terdaftar sebagai ${profile.role}. Pilih tab ${roleName(profile.role)}.`,
        });
        return;
      }
      if (remember) await AsyncStorage.setItem(REMEMBER_KEY, identifier.trim()).catch(() => {});
      else await AsyncStorage.removeItem(REMEMBER_KEY).catch(() => {});
      setJustSignedIn(true);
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
      <Illustration variant={isAdmin ? 'guru' : role} style={styles.illustration} />

      <Text style={styles.title}>{isAdmin ? 'Masuk sebagai Pengelola Materi' : 'Selamat Datang di Raksara!'}</Text>
      <Text style={styles.tagline}>{copy.tagline}</Text>

      {isAdmin ? null : (
        <View style={styles.tabs}>
          <RoleTab label={roleName(role)} active accent={accent} onPress={() => {}} />
          <View style={styles.tabGap} />
          <RoleTab label={roleName(otherRole)} active={false} accent={accent} onPress={() => setRole(otherRole)} />
        </View>
      )}

      <AppTextInput
        icon="mail-outline"
        placeholder={identifierLabel}
        value={identifier}
        onChangeText={setIdentifier}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        fieldStyle={[styles.field, { borderColor: accent.outline }]}
        error={errors.identifier}
      />
      <AppTextInput
        icon="lock-closed-outline"
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secure
        fieldStyle={[styles.field, { borderColor: accent.outline }]}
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

      <Button title="Masuk" onPress={handleLogin} loading={submitting} style={styles.submit} />

      {isAdmin ? (
        <Text style={[styles.footerText, styles.adminNote]}>Akun pengelola dibuat oleh tim Raksara.</Text>
      ) : (
        <View style={styles.footer}>
          <Text style={styles.footerText}>Belum punya akun?  </Text>
          <Pressable
            hitSlop={8}
            onPress={() => navigation.navigate(role === 'siswa' ? ROUTES.DAFTAR_SISWA : ROUTES.DAFTAR_GURU)}
          >
            <Text style={styles.footerText}>Daftar</Text>
          </Pressable>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: { alignSelf: 'center', marginTop: spacing.md, marginBottom: spacing.lg },
  // Ilustrasi sedikit melebar melewati padding layar, seperti di mockup.
  illustration: { width: undefined, alignSelf: 'stretch', marginHorizontal: -spacing.sm },
  title: {
    fontSize: fontSize.subtitle + 1,
    fontWeight: '700',
    color: colors.primaryDark,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  tagline: {
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: spacing.xs,
    marginBottom: spacing.xl,
  },
  tabs: { flexDirection: 'row', marginBottom: spacing.lg + spacing.xs },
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
  },
  tabLabel: { fontSize: fontSize.body, color: colors.textMuted },
  tabLabelActive: { color: colors.background, fontWeight: '600' },
  field: { paddingVertical: 2, borderRadius: radius.md + 2 },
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
    borderColor: colors.primary,
    marginRight: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: colors.primaryDark, borderColor: colors.primaryDark },
  small: { fontSize: fontSize.caption, color: colors.text },
  link: { fontSize: fontSize.caption, color: colors.primary },
  formError: { color: colors.danger, fontSize: fontSize.caption, textAlign: 'center', marginBottom: spacing.md },
  submit: { paddingVertical: spacing.md + 2, marginTop: spacing.sm },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.md, marginBottom: spacing.md },
  footerText: { fontSize: fontSize.caption, color: colors.textMuted },
  adminNote: { textAlign: 'center', marginVertical: spacing.md },
});
