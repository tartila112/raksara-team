// Latihan Soal — Tabel 2.1 no. 9 — mengerjakan soal pilihan ganda (tabel questions).
// Pemilik: PJ-3. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function LatihanSoalScreen() {
  return (
    <PlaceholderScreen
      title="Latihan Soal"
      owner="PJ-3"
      description="Tabel 2.1 no. 9 — mengerjakan soal pilihan ganda (tabel questions)."
      links={[
        { label: 'Hasil Latihan', route: ROUTES.HASIL_LATIHAN },
      ]}
    />
  );
}
