// Progres — Tabel 2.1 no. 14 — materi selesai, riwayat nilai, rekap kehadiran, materi perlu diperkuat.
// Pemilik: PJ-5. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function ProgresScreen() {
  return (
    <PlaceholderScreen
      title="Progres"
      owner="PJ-5"
      description="Tabel 2.1 no. 14 — materi selesai, riwayat nilai, rekap kehadiran, materi perlu diperkuat."
      links={[
        { label: 'Detail Nilai Tugas', route: ROUTES.DETAIL_NILAI_TUGAS },
      ]}
    />
  );
}
