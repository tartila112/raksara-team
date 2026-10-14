// Tugas & Penilaian — Tabel 2.1 no. 19 — guru memilih tugas yang akan dinilai.
// Pemilik: PJ-3. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function PilihTugasPenilaianScreen() {
  return (
    <PlaceholderScreen
      title="Tugas & Penilaian"
      owner="PJ-3"
      description="Tabel 2.1 no. 19 — guru memilih tugas yang akan dinilai."
      links={[
        { label: 'Daftar Pengumpulan', route: ROUTES.DAFTAR_PENGUMPULAN },
        { label: 'Buat Tugas Baru', route: ROUTES.BUAT_TUGAS },
      ]}
    />
  );
}
