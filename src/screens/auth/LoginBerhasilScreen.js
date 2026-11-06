// Login Berhasil — Tanda berhasil masuk untuk siswa & guru, lalu lanjut ke langkah berikutnya.
// Pemilik: PJ-1. Hanya tampil tepat setelah login dari layar Login (lihat RootNavigator).
// route.params.nextRoute: dashboard (SISWA_TABS / GURU_TABS) atau onboarding (GABUNG_KELAS / BUAT_KELAS).
import { useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import BerhasilLayout from './BerhasilLayout';

const COPY = {
  siswa: {
    roleName: 'Siswa',
    dashboard: 'Materi, tugas, dan progres belajar dari kelasmu sudah menunggu di dashboard.',
    onboarding: 'Langkah berikutnya: gabung ke kelas dengan kode yang dibagikan guru.',
    onboardingButton: 'Gabung Kelas',
  },
  guru: {
    roleName: 'Guru',
    dashboard: 'Kelas, materi, tugas, dan presensi siswa siap kamu kelola dari dashboard.',
    onboarding: 'Langkah berikutnya: buat kelas pertamamu agar siswa bisa bergabung.',
    onboardingButton: 'Buat Kelas',
  },
  admin: {
    roleName: 'Pengelola',
    dashboard: 'Unggah video, audio, modul, dan latihan soal ke Pustaka Materi untuk semua pengguna.',
  },
};

export default function LoginBerhasilScreen({ navigation, route }) {
  const { profile, role, setJustSignedIn } = useAuth();
  const copy = COPY[role] ?? COPY.siswa;
  const nextRoute = route.params?.nextRoute;
  const isOnboarding = nextRoute === ROUTES.GABUNG_KELAS || nextRoute === ROUTES.BUAT_KELAS;
  const firstName = profile?.full_name?.split(' ')[0];

  // Sudah ditampilkan: jangan tampil lagi bila navigator dimuat ulang di sesi yang sama.
  useEffect(() => setJustSignedIn(false), [setJustSignedIn]);

  function handleContinue() {
    if (isOnboarding) navigation.replace(nextRoute);
    else navigation.reset({ index: 0, routes: [{ name: nextRoute }] });
  }

  return (
    <BerhasilLayout
      showLogo={role === 'guru'}
      title="Login Berhasil"
      subtitle={firstName ? `Selamat datang, ${firstName}!` : 'Selamat datang kembali!'}
      cardText={`Masuk sebagai ${copy.roleName}`}
      body={isOnboarding ? copy.onboarding : copy.dashboard}
      buttonTitle={isOnboarding ? copy.onboardingButton : `Masuk ke Dashboard ${copy.roleName}`}
      onPress={handleContinue}
    />
  );
}
