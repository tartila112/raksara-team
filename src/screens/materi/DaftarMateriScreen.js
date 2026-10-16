// Materi — Daftar materi per kelas beserta status selesai.
// Pemilik: PJ-4. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function DaftarMateriScreen() {
  return (
    <PlaceholderScreen
      title="Materi"
      owner="PJ-4"
      description="Daftar materi per kelas beserta status selesai."
      links={[
        { label: 'Detail Materi', route: ROUTES.DETAIL_MATERI },
      ]}
    />
  );
}
