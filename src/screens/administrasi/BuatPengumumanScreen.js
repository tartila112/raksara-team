// Buat Pengumuman — Guru menulis pengumuman untuk kelas tertentu.
// Pemilik: PJ-2. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function BuatPengumumanScreen() {
  return (
    <PlaceholderScreen
      title="Buat Pengumuman"
      owner="PJ-2"
      description="Guru menulis pengumuman untuk kelas tertentu."
      links={[
        { label: 'Berhasil Disimpan', route: ROUTES.BERHASIL_DISIMPAN },
      ]}
    />
  );
}
