// Menentukan navigator yang tampil: belum login → AuthStack, siswa → SiswaStack, guru → GuruStack.
// Pemilik: PJ-1.
import { NavigationContainer } from '@react-navigation/native';
import { LoadingView } from '../components';
import { useAuth } from '../context/AuthContext';
import AuthStack from './AuthStack';
import GuruStack from './GuruStack';
import SiswaStack from './SiswaStack';

export default function RootNavigator() {
  const { loading, role } = useAuth();

  if (loading) return <LoadingView />;

  let navigator = <AuthStack />;
  if (role === 'siswa') navigator = <SiswaStack />;
  if (role === 'guru') navigator = <GuruStack />;

  return <NavigationContainer>{navigator}</NavigationContainer>;
}
