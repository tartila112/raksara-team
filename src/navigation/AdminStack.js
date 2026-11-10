// Navigasi Pengelola Materi (admin): 3 tab utama + layar kelola pustaka. Pemilik: PJ-1.
// Admin hanya mengelola Pustaka Materi (materi umum); tidak punya kelas.
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginBerhasilScreen from '../screens/auth/LoginBerhasilScreen';
import ProfilScreen from '../screens/auth/ProfilScreen';
import BerandaAdminScreen from '../screens/pustaka/BerandaAdminScreen';
import DetailTopikScreen from '../screens/pustaka/DetailTopikScreen';
import FormMateriPustakaScreen from '../screens/pustaka/FormMateriPustakaScreen';
import FormTopikScreen from '../screens/pustaka/FormTopikScreen';
import HasilLatihanPustakaScreen from '../screens/pustaka/HasilLatihanPustakaScreen';
import KelolaPustakaScreen from '../screens/pustaka/KelolaPustakaScreen';
import KelolaSoalPustakaScreen from '../screens/pustaka/KelolaSoalPustakaScreen';
import KelolaTopikScreen from '../screens/pustaka/KelolaTopikScreen';
import LatihanPustakaScreen from '../screens/pustaka/LatihanPustakaScreen';
import MateriPustakaScreen from '../screens/pustaka/MateriPustakaScreen';
import PustakaScreen from '../screens/pustaka/PustakaScreen';
import { stackScreenOptions, tabNavigatorProps } from './options';
import { ROUTES } from './routes';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function AdminTabs() {
  return (
    <Tab.Navigator {...tabNavigatorProps}>
      <Tab.Screen name={ROUTES.BERANDA_ADMIN} component={BerandaAdminScreen} options={{ title: 'Beranda' }} />
      <Tab.Screen
        name={ROUTES.KELOLA_PUSTAKA}
        component={KelolaPustakaScreen}
        options={{ title: 'Kelola Pustaka', tabBarLabel: 'Kelola' }}
      />
      <Tab.Screen name={ROUTES.PUSTAKA} component={PustakaScreen} options={{ title: 'Pratinjau' }} />
    </Tab.Navigator>
  );
}

export default function AdminStack({ initialRouteName = ROUTES.ADMIN_TABS }) {
  return (
    <Stack.Navigator initialRouteName={initialRouteName} screenOptions={stackScreenOptions}>
      <Stack.Screen name={ROUTES.ADMIN_TABS} component={AdminTabs} options={{ headerShown: false }} />
      <Stack.Screen
        name={ROUTES.LOGIN_BERHASIL}
        component={LoginBerhasilScreen}
        initialParams={{ nextRoute: ROUTES.ADMIN_TABS }}
        options={{ headerShown: false, gestureEnabled: false }}
      />
      <Stack.Screen name={ROUTES.KELOLA_TOPIK} component={KelolaTopikScreen} options={{ title: 'Kelola Topik' }} />
      <Stack.Screen name={ROUTES.FORM_TOPIK} component={FormTopikScreen} options={{ title: 'Topik Baru' }} />
      <Stack.Screen name={ROUTES.FORM_MATERI_PUSTAKA} component={FormMateriPustakaScreen} options={{ title: 'Tambah Materi' }} />
      <Stack.Screen name={ROUTES.KELOLA_SOAL_PUSTAKA} component={KelolaSoalPustakaScreen} options={{ title: 'Kelola Soal' }} />
      <Stack.Screen name={ROUTES.DETAIL_TOPIK} component={DetailTopikScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.MATERI_PUSTAKA} component={MateriPustakaScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.LATIHAN_PUSTAKA} component={LatihanPustakaScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.HASIL_LATIHAN_PUSTAKA} component={HasilLatihanPustakaScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.PROFIL} component={ProfilScreen} options={{ title: 'Profil' }} />
    </Stack.Navigator>
  );
}