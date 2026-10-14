// Kelola Jadwal — Guru menambah dan mengubah jadwal pelajaran kelas.
// Pemilik: PJ-2. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function KelolaJadwalScreen() {
  return (
    <PlaceholderScreen
      title="Kelola Jadwal"
      owner="PJ-2"
      description="Guru menambah dan mengubah jadwal pelajaran kelas."
      links={[
        { label: 'Berhasil Disimpan', route: ROUTES.BERHASIL_DISIMPAN },
      ]}
    />
  );
}
