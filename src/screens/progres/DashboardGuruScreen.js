// Beranda Guru — Tabel 2.1 no. 16 — ringkasan kelas, perlu dinilai, kehadiran.
// Pemilik: PJ-5. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function DashboardGuruScreen() {
  return (
    <PlaceholderScreen
      title="Beranda Guru"
      owner="PJ-5"
      description="Tabel 2.1 no. 16 — ringkasan kelas, perlu dinilai, kehadiran."
      links={[
        { label: 'Rekap Nilai & Presensi', route: ROUTES.REKAP },
        { label: 'Kelola Jadwal', route: ROUTES.KELOLA_JADWAL },
        { label: 'Buat Pengumuman', route: ROUTES.BUAT_PENGUMUMAN },
        { label: 'Pengumuman Kelas', route: ROUTES.PENGUMUMAN },
        { label: 'Profil', route: ROUTES.PROFIL },
      ]}
    />
  );
}
