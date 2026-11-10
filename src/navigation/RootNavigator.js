// Menentukan navigator yang tampil: belum login → AuthStack, siswa → SiswaStack, guru → GuruStack,
// admin (Pengelola Materi) → AdminStack.
// Pengguna yang belum punya kelas dibuka langsung di Gabung Kelas (siswa) / Buat Kelas (guru).
// Pemilik: PJ-1.
import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { Button, LoadingView, Mascot, Screen } from '../components';
import { useAuth } from '../context/AuthContext';
import { needsClassOnboarding } from '../services/kelas';
import { colors, fonts, fontSize, spacing } from '../theme';
import AdminStack from './AdminStack';
import AuthStack from './AuthStack';
import GuruStack from './GuruStack';
import { navigationTheme } from './options';
import { ROUTES } from './routes';
import SiswaStack from './SiswaStack';

// Sesi ada tetapi profil tidak terbaca (mis. akun tanpa baris profiles). Tanpa layar ini
// pengguna akan terlempar diam-diam ke Pilih Peran.
function ProfileProblem({ message, onSignOut }) {
  return (
    <Screen contentStyle={styles.problem}>
      <Mascot size={120} mood="sad" style={styles.problemMascot} />
      <Text style={styles.problemTitle}>Profil akun tidak ditemukan</Text>
      <Text style={styles.problemText}>
        Akun berhasil masuk, tetapi data profilnya tidak bisa dimuat{message ? ` (${message})` : ''}. Hubungi admin, lalu
        coba masuk lagi.
      </Text>
      <Button title="Keluar" variant="secondary" onPress={onSignOut} />
    </Screen>
  );
}

export default function RootNavigator() {
  const { initializing, profileLoading, profileError, role, session, holdAuthStack, justSignedIn, signOut } =
    useAuth();
  const userId = session?.user?.id;
  // { userId, needed } — hasil cek onboarding untuk pengguna yang sedang login.
  const [onboarding, setOnboarding] = useState(null);

  useEffect(() => {
    // Admin (Pengelola Materi) tidak punya kelas, jadi tidak perlu cek onboarding.
    if (!userId || !role || role === 'admin') return;
    let active = true;
    needsClassOnboarding(role)
      .then((needed) => active && setOnboarding({ userId, needed }))
      .catch(() => active && setOnboarding({ userId, needed: false }));
    return () => {
      active = false;
    };
  }, [userId, role]);

  // Layar Login/Daftar sedang memproses: AuthStack tidak boleh dilepas, apa pun status sesinya.
  if (holdAuthStack) {
    return (
      <NavigationContainer theme={navigationTheme}>
        <AuthStack />
      </NavigationContainer>
    );
  }

  // LoadingView menggantikan seluruh navigator, jadi hanya dipakai saat aplikasi baru dibuka atau
  // saat ada pengguna login yang datanya masih dimuat — tidak pernah saat belum login, supaya
  // layar AuthStack (mis. Pendaftaran Berhasil) tidak ter-reset ke Pilih Peran.
  const checkingOnboarding = Boolean(userId && role) && role !== 'admin' && onboarding?.userId !== userId;
  if (initializing || (userId && (profileLoading || checkingOnboarding))) return <LoadingView />;

  if (userId && !role) return <ProfileProblem message={profileError} onSignOut={signOut} />;

  const needsOnboarding = Boolean(userId) && onboarding?.userId === userId && onboarding.needed;
  if (__DEV__) {
    console.log('[nav] tampil:', role ? `${role}Stack` : 'AuthStack', {
      login: Boolean(userId),
      baruLogin: justSignedIn,
      perluOnboarding: needsOnboarding,
    });
  }

  // Setelah login: Login Berhasil → (Gabung Kelas / Buat Kelas jika belum punya kelas) → dashboard.
  // Sesi tersimpan saat aplikasi dibuka: langsung ke langkah berikutnya tanpa Login Berhasil.
  let navigator = <AuthStack />;
  if (role === 'siswa') {
    const nextRoute = needsOnboarding ? ROUTES.GABUNG_KELAS : ROUTES.SISWA_TABS;
    navigator = (
      <SiswaStack initialRouteName={justSignedIn ? ROUTES.LOGIN_BERHASIL : nextRoute} afterLoginRoute={nextRoute} />
    );
  }
  if (role === 'guru') {
    const nextRoute = needsOnboarding ? ROUTES.BUAT_KELAS : ROUTES.GURU_TABS;
    navigator = (
      <GuruStack initialRouteName={justSignedIn ? ROUTES.LOGIN_BERHASIL : nextRoute} afterLoginRoute={nextRoute} />
    );
  }
  if (role === 'admin') {
    navigator = <AdminStack initialRouteName={justSignedIn ? ROUTES.LOGIN_BERHASIL : ROUTES.ADMIN_TABS} />;
  }

  return <NavigationContainer theme={navigationTheme}>{navigator}</NavigationContainer>;
}

const styles = StyleSheet.create({
  problem: { justifyContent: 'center' },
  problemMascot: { alignSelf: 'center', marginBottom: spacing.md },
  problemTitle: {
    fontFamily: fonts.black,
    fontSize: fontSize.title,
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  problemText: {
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
    color: colors.textMuted,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
});