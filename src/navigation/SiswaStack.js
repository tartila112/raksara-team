// Navigasi siswa: 5 tab utama + layar detail di atasnya. Pemilik: PJ-1.
// PJ modul lain cukup mengubah isi layar; layar baru didaftarkan di sini lewat PR kecil.
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import JadwalScreen from '../screens/administrasi/JadwalScreen';
import PengumumanScreen from '../screens/administrasi/PengumumanScreen';
import LoginBerhasilScreen from '../screens/auth/LoginBerhasilScreen';
import ProfilScreen from '../screens/auth/ProfilScreen';
import BerhasilDisimpanScreen from '../screens/common/BerhasilDisimpanScreen';
import BerhasilBergabungScreen from '../screens/kelas/BerhasilBergabungScreen';
import GabungKelasScreen from '../screens/kelas/GabungKelasScreen';
import DaftarMateriScreen from '../screens/materi/DaftarMateriScreen';
import DetailMateriScreen from '../screens/materi/DetailMateriScreen';
import VideoMateriScreen from '../screens/materi/VideoMateriScreen';
import DashboardSiswaScreen from '../screens/progres/DashboardSiswaScreen';
import DetailTopikScreen from '../screens/pustaka/DetailTopikScreen';
import HasilLatihanPustakaScreen from '../screens/pustaka/HasilLatihanPustakaScreen';
import LatihanPustakaScreen from '../screens/pustaka/LatihanPustakaScreen';
import MateriPustakaScreen from '../screens/pustaka/MateriPustakaScreen';
import PustakaScreen from '../screens/pustaka/PustakaScreen';
import ProgresScreen from '../screens/progres/ProgresScreen';
import DaftarTugasScreen from '../screens/tugas/DaftarTugasScreen';
import DetailNilaiTugasScreen from '../screens/tugas/DetailNilaiTugasScreen';
import DetailTugasScreen from '../screens/tugas/DetailTugasScreen';
import HasilLatihanScreen from '../screens/tugas/HasilLatihanScreen';
import LatihanSoalScreen from '../screens/tugas/LatihanSoalScreen';
import TugasTerkumpulScreen from '../screens/tugas/TugasTerkumpulScreen';
import { stackScreenOptions, tabNavigatorProps } from './options';
import { ROUTES } from './routes';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function SiswaTabs() {
  return (
    <Tab.Navigator {...tabNavigatorProps}>
      <Tab.Screen name={ROUTES.DASHBOARD_SISWA} component={DashboardSiswaScreen} options={{ title: 'Beranda' }} />
      <Tab.Screen name={ROUTES.DAFTAR_MATERI} component={DaftarMateriScreen} options={{ title: 'Materi' }} />
      <Tab.Screen name={ROUTES.PUSTAKA} component={PustakaScreen} options={{ title: 'Pustaka' }} />
      <Tab.Screen name={ROUTES.DAFTAR_TUGAS} component={DaftarTugasScreen} options={{ title: 'Tugas' }} />
      <Tab.Screen name={ROUTES.PROGRES} component={ProgresScreen} options={{ title: 'Progres' }} />
    </Tab.Navigator>
  );
}

// afterLoginRoute: tujuan tombol di Login Berhasil (dashboard, atau onboarding kelas).
export default function SiswaStack({ initialRouteName = ROUTES.SISWA_TABS, afterLoginRoute = ROUTES.SISWA_TABS }) {
  return (
    <Stack.Navigator initialRouteName={initialRouteName} screenOptions={stackScreenOptions}>
      <Stack.Screen name={ROUTES.SISWA_TABS} component={SiswaTabs} options={{ headerShown: false }} />
      <Stack.Screen
        name={ROUTES.LOGIN_BERHASIL}
        component={LoginBerhasilScreen}
        initialParams={{ nextRoute: afterLoginRoute }}
        options={{ headerShown: false, gestureEnabled: false }}
      />
      <Stack.Screen name={ROUTES.DETAIL_MATERI} component={DetailMateriScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.VIDEO_MATERI} component={VideoMateriScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.LATIHAN_SOAL} component={LatihanSoalScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.HASIL_LATIHAN} component={HasilLatihanScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.DETAIL_TUGAS} component={DetailTugasScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.TUGAS_TERKUMPUL} component={TugasTerkumpulScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.DETAIL_NILAI_TUGAS} component={DetailNilaiTugasScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.GABUNG_KELAS} component={GabungKelasScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name={ROUTES.BERHASIL_BERGABUNG}
        component={BerhasilBergabungScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen name={ROUTES.DETAIL_TOPIK} component={DetailTopikScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.MATERI_PUSTAKA} component={MateriPustakaScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.LATIHAN_PUSTAKA} component={LatihanPustakaScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.HASIL_LATIHAN_PUSTAKA} component={HasilLatihanPustakaScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.JADWAL} component={JadwalScreen} options={{ title: 'Jadwal' }} />
      <Stack.Screen name={ROUTES.PENGUMUMAN} component={PengumumanScreen} options={{ title: 'Pengumuman' }} />
      <Stack.Screen name={ROUTES.PROFIL} component={ProfilScreen} options={{ title: 'Profil' }} />
      <Stack.Screen name={ROUTES.BERHASIL_DISIMPAN} component={BerhasilDisimpanScreen} options={{ title: 'Berhasil' }} />
    </Stack.Navigator>
  );
}