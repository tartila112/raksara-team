// Detail Materi — Tabel 2.1 no. 6 — materi teks, gambar/diagram, modul, dan tombol Tandai Selesai.
// Pemilik: PJ-4. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function DetailMateriScreen() {
  return (
    <PlaceholderScreen
      title="Detail Materi"
      owner="PJ-4"
      description="Tabel 2.1 no. 6 — materi teks, gambar/diagram, modul, dan tombol Tandai Selesai."
      links={[
        { label: 'Materi – Video', route: ROUTES.VIDEO_MATERI },
        { label: 'Latihan Soal', route: ROUTES.LATIHAN_SOAL },
      ]}
    />
  );
}
