// Kelola Kelas — Guru membuat kelas, melihat kode kelas, dan daftar kelasnya.
// Pemilik: PJ-1. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function KelolaKelasScreen() {
  return (
    <PlaceholderScreen
      title="Kelola Kelas"
      owner="PJ-1"
      description="Guru membuat kelas, melihat kode kelas, dan daftar kelasnya."
      links={[
        { label: 'Buat Kelas', route: ROUTES.BUAT_KELAS },
        { label: 'Anggota Kelas', route: ROUTES.ANGGOTA_KELAS },
      ]}
    />
  );
}
