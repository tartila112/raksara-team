// Daftar Guru — Tabel 2.1 no. 4 — membuat akun guru (nama, NIP, email, kata sandi).
// Pemilik: PJ-1. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function DaftarGuruScreen() {
  return (
    <PlaceholderScreen
      title="Daftar Guru"
      owner="PJ-1"
      description="Tabel 2.1 no. 4 — membuat akun guru (nama, NIP, email, kata sandi)."
      links={[
        { label: 'Pendaftaran Berhasil', route: ROUTES.PENDAFTARAN_BERHASIL },
      ]}
    />
  );
}
