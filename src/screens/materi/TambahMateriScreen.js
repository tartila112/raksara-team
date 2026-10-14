// Tambah Materi — Guru mengunggah gambar, video, atau modul ke bucket materials.
// Pemilik: PJ-4. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function TambahMateriScreen() {
  return (
    <PlaceholderScreen
      title="Tambah Materi"
      owner="PJ-4"
      description="Guru mengunggah gambar, video, atau modul ke bucket materials."
      links={[
        { label: 'Berhasil Disimpan', route: ROUTES.BERHASIL_DISIMPAN },
      ]}
    />
  );
}
