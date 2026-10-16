// Buat Tugas Baru — Tabel 2.1 no. 23 — membuat tugas/latihan, tenggat, lampiran, dan materi terkait.
// Pemilik: PJ-3. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function BuatTugasScreen() {
  return (
    <PlaceholderScreen
      title="Buat Tugas Baru"
      owner="PJ-3"
      description="Tabel 2.1 no. 23 — membuat tugas/latihan, tenggat, lampiran, dan materi terkait."
      links={[
        { label: 'Tambah Soal Latihan', route: ROUTES.TAMBAH_SOAL },
        { label: 'Berhasil Disimpan', route: ROUTES.BERHASIL_DISIMPAN },
      ]}
    />
  );
}
