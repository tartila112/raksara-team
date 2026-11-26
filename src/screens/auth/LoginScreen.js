// Login — Tabel 2.1 no. 2 — masuk dengan NIS/NIP atau email dan kata sandi.
// Pemilik: PJ-1.
// route.params.role: 'siswa' | 'guru' | 'admin' (dari Pilih Peran / Pendaftaran Berhasil).
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { AppTextInput, Button, Card, Illustration, InfoBox, Screen, SegmentedControl, StepHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { signIn, signOut } from '../../services/auth';
import { colors, fonts, fontSize, radius, spacing } from '../../theme';
import { notify } from '../../lib/dialog';

// "Ingat saya" menyimpan email/NIS/NIP terakhir supaya terisi otomatis.
const REMEMBER_KEY = 'raksara:login-identifier';

const COPY = {
  siswa: { title: 'Halo, Siswa!', tagline: 'Masuk untuk lanjut belajar bersama kelasmu.', idLabel: 'NIS' },
  guru: { title: 'Halo, Guru!', tagline: 'Masuk untuk mengelola kelas, materi, tugas, dan presensi.', idLabel: 'NIP' },
  // Pengelola Materi: akun dibuat tim (bukan lewat Daftar), masuk dengan email saja.
  admin: { title: 'Pengelola Materi', tagline: 'Masuk untuk mengelola Pustaka Materi RAKSARA.', idLabel: null },
};

const ROLE_NAMES = { siswa: 'Siswa', guru: 'Guru', admin: 'Pengelola Materi' };
const ROLE_OPTIONS = [
  { value: 'siswa', label: 'Siswa' },
  { value: 'guru', label: 'Guru' },
];

export default function LoginScreen({ navigation, route }) {
  const { setHoldAuthStack, setJustSignedIn } = useAuth();
  const [role, setRole] = useState(route.params?.role ?? 'siswa');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const copy = COPY[role];
  const isAdmin = role === 'admin';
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

  function handleChangeRole(value) {
    setRole(value);
    setErrors({});
  }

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
                : `Akun ini terdaftar sebagai ${profile.role}. Pilih ${ROLE_NAMES[profile.role]} di atas.`,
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
      // Melepas AuthStack: jika login berhasil, RootNavigator pindah ke tab siswa/guru/admin.
      setHoldAuthStack(false);
    }
  }

  return (
    <Screen>
      <StepHeader />
      <Illustration variant={role} />

      <Text style={styles.title}>{copy.title}</Text>
      <Text style={styles.tagline}>{copy.tagline}</Text>

      {isAdmin ? null : (
        <SegmentedControl options={ROLE_OPTIONS} value={role} onChange={handleChangeRole} style={styles.segment} />
      )}

      <Card>
        <AppTextInput
          label={identifierLabel}
          icon="mail-outline"
          placeholder={copy.idLabel ? `nama@email.com atau ${copy.idLabel}` : 'nama@email.com'}
          value={identifier}
          onChangeText={setIdentifier}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          error={errors.identifier}
        />
        <AppTextInput
          label="Password"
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
            hitSlop={6}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: remember }}
          >
            <View style={[styles.checkbox, remember && styles.checkboxOn]}>
              {remember ? <Ionicons name="checkmark" size={13} color={colors.white} /> : null}
            </View>
            <Text style={styles.small}>Ingat saya</Text>
          </Pressable>
          <Pressable
            hitSlop={8}
            onPress={() =>
              notify('Lupa password', 'Hubungi guru atau admin sekolah untuk mengatur ulang password akunmu.')
            }
          >
            <Text style={styles.link}>Lupa password?</Text>
          </Pressable>
        </View>
      </Card>

      {errors.form ? <InfoBox tone="rose" message={errors.form} style={styles.formError} /> : null}

      <Button title="Masuk" icon="arrow-forward" onPress={handleLogin} loading={submitting} />

      {isAdmin ? (
        <Text style={[styles.footerText, styles.adminNote]}>Akun pengelola dibuat oleh tim RAKSARA.</Text>
      ) : (
        <View style={styles.footer}>
          <Text style={styles.footerText}>Belum punya akun? </Text>
          <Pressable
            hitSlop={8}
            onPress={() => navigation.navigate(role === 'siswa' ? ROUTES.DAFTAR_SISWA : ROUTES.DAFTAR_GURU)}
          >
            <Text style={styles.footerLink}>Daftar sekarang</Text>
          </Pressable>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: fonts.black,
    fontSize: fontSize.heading,
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
  tagline: {
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  segment: { marginBottom: spacing.md },

  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  remember: { flexDirection: 'row', alignItems: 'center' },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.lavenderBorder,
    backgroundColor: colors.white,
    marginRight: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  small: { fontFamily: fonts.semibold, fontSize: fontSize.caption + 1, color: colors.text },
  link: { fontFamily: fonts.bold, fontSize: fontSize.caption + 1, color: colors.primary },

  formError: { marginBottom: spacing.md },

  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.lg, marginBottom: spacing.sm },
  footerText: { fontFamily: fonts.regular, fontSize: fontSize.caption + 1, color: colors.textMuted },
  footerLink: { fontFamily: fonts.extrabold, fontSize: fontSize.caption + 1, color: colors.primaryDark },
  adminNote: {
    textAlign: 'center',
    marginTop: spacing.lg,
    padding: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
    overflow: 'hidden',
  },
});