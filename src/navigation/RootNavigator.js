// Menentukan navigator yang tampil: belum login → AuthStack, siswa → SiswaStack, guru → GuruStack.
// Pengguna yang belum punya kelas dibuka langsung di Gabung Kelas (siswa) / Buat Kelas (guru).
// Pemilik: PJ-1.
import { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { LoadingView } from '../components';
import { useAuth } from '../context/AuthContext';
import { needsClassOnboarding } from '../services/kelas';
import AuthStack from './AuthStack';
import GuruStack from './GuruStack';
import { ROUTES } from './routes';
import SiswaStack from './SiswaStack';

export default function RootNavigator() {
  const { loading, role, session, holdAuthStack } = useAuth();
  const userId = session?.user?.id;
  // { userId, needed } — hasil cek onboarding untuk pengguna yang sedang login.
  const [onboarding, setOnboarding] = useState(null);

  useEffect(() => {
    if (!userId || !role) return;
    let active = true;
    needsClassOnboarding(role)
      .then((needed) => active && setOnboarding({ userId, needed }))
      .catch(() => active && setOnboarding({ userId, needed: false }));
    return () => {
      active = false;
    };
  }, [userId, role]);

  const checkingOnboarding = Boolean(userId && role) && onboarding?.userId !== userId;
  if (!holdAuthStack && (loading || checkingOnboarding)) return <LoadingView />;

  const needsOnboarding = Boolean(userId) && onboarding?.userId === userId && onboarding.needed;

  let navigator = <AuthStack />;
  if (!holdAuthStack && role === 'siswa') {
    navigator = <SiswaStack initialRouteName={needsOnboarding ? ROUTES.GABUNG_KELAS : ROUTES.SISWA_TABS} />;
  }
  if (!holdAuthStack && role === 'guru') {
    navigator = <GuruStack initialRouteName={needsOnboarding ? ROUTES.BUAT_KELAS : ROUTES.GURU_TABS} />;
  }

  return <NavigationContainer>{navigator}</NavigationContainer>;
}
