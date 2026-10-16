// Layar sebelum login. Pemilik: PJ-1.
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import DaftarGuruScreen from '../screens/auth/DaftarGuruScreen';
import DaftarSiswaScreen from '../screens/auth/DaftarSiswaScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import PendaftaranBerhasilScreen from '../screens/auth/PendaftaranBerhasilScreen';
import PilihPeranScreen from '../screens/auth/PilihPeranScreen';
import { ROUTES } from './routes';

const Stack = createNativeStackNavigator();

export default function AuthStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name={ROUTES.PILIH_PERAN} component={PilihPeranScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.LOGIN} component={LoginScreen} options={{ title: 'Login' }} />
      <Stack.Screen name={ROUTES.DAFTAR_SISWA} component={DaftarSiswaScreen} options={{ title: 'Daftar Siswa' }} />
      <Stack.Screen name={ROUTES.DAFTAR_GURU} component={DaftarGuruScreen} options={{ title: 'Daftar Guru' }} />
      <Stack.Screen
        name={ROUTES.PENDAFTARAN_BERHASIL}
        component={PendaftaranBerhasilScreen}
        options={{ title: 'Pendaftaran Berhasil', headerBackVisible: false }}
      />
    </Stack.Navigator>
  );
}
