// Detail Tugas — Tabel 2.1 no. 12 — instruksi, tenggat, dan unggah berkas jawaban.
// Pemilik: PJ-3. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function DetailTugasScreen() {
  return (
    <PlaceholderScreen
      title="Detail Tugas"
      owner="PJ-3"
      description="Tabel 2.1 no. 12 — instruksi, tenggat, dan unggah berkas jawaban."
      links={[
        { label: 'Tugas Terkumpul', route: ROUTES.TUGAS_TERKUMPUL },
      ]}
    />
  );
}
