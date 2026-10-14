// Tugas — Tabel 2.1 no. 11 — daftar tugas beserta statusnya.
// Pemilik: PJ-3. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function DaftarTugasScreen() {
  return (
    <PlaceholderScreen
      title="Tugas"
      owner="PJ-3"
      description="Tabel 2.1 no. 11 — daftar tugas beserta statusnya."
      links={[
        { label: 'Detail Tugas', route: ROUTES.DETAIL_TUGAS },
        { label: 'Latihan Soal', route: ROUTES.LATIHAN_SOAL },
      ]}
    />
  );
}
