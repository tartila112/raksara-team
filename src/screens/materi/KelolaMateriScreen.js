// Kelola Materi — Tabel 2.1 no. 24 — guru melihat dan mengatur materi kelas.
// Pemilik: PJ-4. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function KelolaMateriScreen() {
  return (
    <PlaceholderScreen
      title="Kelola Materi"
      owner="PJ-4"
      description="Tabel 2.1 no. 24 — guru melihat dan mengatur materi kelas."
      links={[
        { label: 'Tambah Materi', route: ROUTES.TAMBAH_MATERI },
        { label: 'Detail Materi', route: ROUTES.DETAIL_MATERI },
      ]}
    />
  );
}
