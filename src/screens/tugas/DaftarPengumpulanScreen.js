// Daftar Pengumpulan — Tabel 2.1 no. 20–21 — daftar pengumpulan siswa dan nilainya.
// Pemilik: PJ-3. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function DaftarPengumpulanScreen() {
  return (
    <PlaceholderScreen
      title="Daftar Pengumpulan"
      owner="PJ-3"
      description="Tabel 2.1 no. 20–21 — daftar pengumpulan siswa dan nilainya."
      links={[
        { label: 'Detail Penilaian', route: ROUTES.DETAIL_PENILAIAN },
      ]}
    />
  );
}
