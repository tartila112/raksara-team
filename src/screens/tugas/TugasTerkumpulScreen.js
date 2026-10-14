// Tugas Terkumpul — Tabel 2.1 no. 13 — konfirmasi pengumpulan tugas.
// Pemilik: PJ-3. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function TugasTerkumpulScreen() {
  return (
    <PlaceholderScreen
      title="Tugas Terkumpul"
      owner="PJ-3"
      description="Tabel 2.1 no. 13 — konfirmasi pengumpulan tugas."
      links={[
        { label: 'Detail Nilai Tugas', route: ROUTES.DETAIL_NILAI_TUGAS },
      ]}
    />
  );
}
