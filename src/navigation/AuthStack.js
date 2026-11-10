// Layar sebelum login. Pemilik: PJ-1.
// Semua layar memakai header sendiri (StepHeader), jadi header bawaan disembunyikan.
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import DaftarGuruScreen from '../screens/auth/DaftarGuruScreen';
import DaftarSiswaScreen from '../screens/auth/DaftarSiswaScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import PendaftaranBerhasilScreen from '../screens/auth/PendaftaranBerhasilScreen';
import PilihPeranScreen from '../screens/auth/PilihPeranScreen';
import { stackScreenOptions } from './options';
import { ROUTES } from './routes';

const Stack = createNativeStackNavigator();

export default function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ ...stackScreenOptions, headerShown: false }}>
      <Stack.Screen name={ROUTES.PILIH_PERAN} component={PilihPeranScreen} />
      <Stack.Screen name={ROUTES.LOGIN} component={LoginScreen} />
      <Stack.Screen name={ROUTES.DAFTAR_SISWA} component={DaftarSiswaScreen} />
      <Stack.Screen name={ROUTES.DAFTAR_GURU} component={DaftarGuruScreen} />
      <Stack.Screen
        name={ROUTES.PENDAFTARAN_BERHASIL}
        component={PendaftaranBerhasilScreen}
        options={{ gestureEnabled: false }}
      />
    </Stack.Navigator>
  );
}