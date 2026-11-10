// Navigasi guru: 5 tab utama + layar detail di atasnya. Pemilik: PJ-1.
// PJ modul lain cukup mengubah isi layar; layar baru didaftarkan di sini lewat PR kecil.
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import BuatPengumumanScreen from '../screens/administrasi/BuatPengumumanScreen';
import DetailPresensiSiswaScreen from '../screens/administrasi/DetailPresensiSiswaScreen';
import KelolaJadwalScreen from '../screens/administrasi/KelolaJadwalScreen';
import PengumumanScreen from '../screens/administrasi/PengumumanScreen';
import PresensiScreen from '../screens/administrasi/PresensiScreen';
import LoginBerhasilScreen from '../screens/auth/LoginBerhasilScreen';
import ProfilScreen from '../screens/auth/ProfilScreen';
import BerhasilDisimpanScreen from '../screens/common/BerhasilDisimpanScreen';
import AnggotaKelasScreen from '../screens/kelas/AnggotaKelasScreen';
import BuatKelasScreen from '../screens/kelas/BuatKelasScreen';
import KelasBerhasilDibuatScreen from '../screens/kelas/KelasBerhasilDibuatScreen';
import KelolaKelasScreen from '../screens/kelas/KelolaKelasScreen';
import DetailMateriScreen from '../screens/materi/DetailMateriScreen';
import KelolaMateriScreen from '../screens/materi/KelolaMateriScreen';
import TambahMateriScreen from '../screens/materi/TambahMateriScreen';
import VideoMateriScreen from '../screens/materi/VideoMateriScreen';
import DashboardGuruScreen from '../screens/progres/DashboardGuruScreen';
import RekapScreen from '../screens/progres/RekapScreen';
import DetailTopikScreen from '../screens/pustaka/DetailTopikScreen';
import HasilLatihanPustakaScreen from '../screens/pustaka/HasilLatihanPustakaScreen';
import LatihanPustakaScreen from '../screens/pustaka/LatihanPustakaScreen';
import MateriPustakaScreen from '../screens/pustaka/MateriPustakaScreen';
import PustakaScreen from '../screens/pustaka/PustakaScreen';
import BuatTugasScreen from '../screens/tugas/BuatTugasScreen';
import DaftarPengumpulanScreen from '../screens/tugas/DaftarPengumpulanScreen';
import DetailPenilaianScreen from '../screens/tugas/DetailPenilaianScreen';
import HasilLatihanScreen from '../screens/tugas/HasilLatihanScreen';
import LatihanSoalScreen from '../screens/tugas/LatihanSoalScreen';
import PilihTugasPenilaianScreen from '../screens/tugas/PilihTugasPenilaianScreen';
import TambahSoalScreen from '../screens/tugas/TambahSoalScreen';
import { stackScreenOptions, tabNavigatorProps } from './options';
import { ROUTES } from './routes';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function GuruTabs() {
  return (
    <Tab.Navigator {...tabNavigatorProps}>
      <Tab.Screen name={ROUTES.DASHBOARD_GURU} component={DashboardGuruScreen} options={{ title: 'Beranda' }} />
      <Tab.Screen name={ROUTES.KELOLA_KELAS} component={KelolaKelasScreen} options={{ title: 'Kelas' }} />
      <Tab.Screen name={ROUTES.KELOLA_MATERI} component={KelolaMateriScreen} options={{ title: 'Materi' }} />
      <Tab.Screen name={ROUTES.PILIH_TUGAS_PENILAIAN} component={PilihTugasPenilaianScreen} options={{ title: 'Tugas' }} />
      <Tab.Screen name={ROUTES.PRESENSI} component={PresensiScreen} options={{ title: 'Presensi' }} />
    </Tab.Navigator>
  );
}

// afterLoginRoute: tujuan tombol di Login Berhasil (dashboard, atau onboarding kelas).
export default function GuruStack({ initialRouteName = ROUTES.GURU_TABS, afterLoginRoute = ROUTES.GURU_TABS }) {
  return (
    <Stack.Navigator initialRouteName={initialRouteName} screenOptions={stackScreenOptions}>
      <Stack.Screen name={ROUTES.GURU_TABS} component={GuruTabs} options={{ headerShown: false }} />
      <Stack.Screen
        name={ROUTES.LOGIN_BERHASIL}
        component={LoginBerhasilScreen}
        initialParams={{ nextRoute: afterLoginRoute }}
        options={{ headerShown: false, gestureEnabled: false }}
      />
      <Stack.Screen name={ROUTES.BUAT_KELAS} component={BuatKelasScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name={ROUTES.KELAS_BERHASIL_DIBUAT}
        component={KelasBerhasilDibuatScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen name={ROUTES.ANGGOTA_KELAS} component={AnggotaKelasScreen} options={{ title: 'Anggota Kelas' }} />
      <Stack.Screen name={ROUTES.TAMBAH_MATERI} component={TambahMateriScreen} options={{ title: 'Tambah Materi' }} />
      <Stack.Screen name={ROUTES.DETAIL_MATERI} component={DetailMateriScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.VIDEO_MATERI} component={VideoMateriScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.LATIHAN_SOAL} component={LatihanSoalScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.HASIL_LATIHAN} component={HasilLatihanScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.BUAT_TUGAS} component={BuatTugasScreen} options={{ title: 'Buat Tugas' }} />
      <Stack.Screen name={ROUTES.TAMBAH_SOAL} component={TambahSoalScreen} options={{ title: 'Tambah Soal' }} />
      <Stack.Screen name={ROUTES.DAFTAR_PENGUMPULAN} component={DaftarPengumpulanScreen} options={{ title: 'Pengumpulan' }} />
      <Stack.Screen name={ROUTES.DETAIL_PENILAIAN} component={DetailPenilaianScreen} options={{ title: 'Detail Penilaian' }} />
      <Stack.Screen name={ROUTES.DETAIL_PRESENSI_SISWA} component={DetailPresensiSiswaScreen} options={{ title: 'Detail Presensi' }} />
      <Stack.Screen name={ROUTES.KELOLA_JADWAL} component={KelolaJadwalScreen} options={{ title: 'Kelola Jadwal' }} />
      <Stack.Screen name={ROUTES.PENGUMUMAN} component={PengumumanScreen} options={{ title: 'Pengumuman' }} />
      <Stack.Screen name={ROUTES.BUAT_PENGUMUMAN} component={BuatPengumumanScreen} options={{ title: 'Buat Pengumuman' }} />
      <Stack.Screen name={ROUTES.REKAP} component={RekapScreen} options={{ title: 'Rekap' }} />
      <Stack.Screen name={ROUTES.PUSTAKA} component={PustakaScreen} options={{ title: 'Pustaka Materi' }} />
      <Stack.Screen name={ROUTES.DETAIL_TOPIK} component={DetailTopikScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.MATERI_PUSTAKA} component={MateriPustakaScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.LATIHAN_PUSTAKA} component={LatihanPustakaScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.HASIL_LATIHAN_PUSTAKA} component={HasilLatihanPustakaScreen} options={{ headerShown: false }} />
      <Stack.Screen name={ROUTES.PROFIL} component={ProfilScreen} options={{ title: 'Profil' }} />
      <Stack.Screen name={ROUTES.BERHASIL_DISIMPAN} component={BerhasilDisimpanScreen} options={{ title: 'Berhasil' }} />
    </Stack.Navigator>
  );
}