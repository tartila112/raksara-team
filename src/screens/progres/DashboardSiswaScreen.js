// Beranda Siswa — Tabel 2.1 no. 5 — ringkasan tugas, jadwal, pengumuman, dan progres.
// Pemilik: PJ-5. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function DashboardSiswaScreen() {
  return (
    <PlaceholderScreen
      title="Beranda Siswa"
      owner="PJ-5"
      description="Tabel 2.1 no. 5 — ringkasan tugas, jadwal, pengumuman, dan progres."
      links={[
        { label: 'Gabung Kelas', route: ROUTES.GABUNG_KELAS },
        { label: 'Jadwal Pelajaran', route: ROUTES.JADWAL },
        { label: 'Pengumuman Kelas', route: ROUTES.PENGUMUMAN },
        { label: 'Profil', route: ROUTES.PROFIL },
      ]}
    />
  );
}
