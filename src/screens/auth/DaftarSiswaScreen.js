// Daftar Siswa — Tabel 2.1 no. 3 — membuat akun siswa (nama, NIS, email, kelas, kata sandi).
// Pemilik: PJ-1. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function DaftarSiswaScreen() {
  return (
    <PlaceholderScreen
      title="Daftar Siswa"
      owner="PJ-1"
      description="Tabel 2.1 no. 3 — membuat akun siswa (nama, NIS, email, kelas, kata sandi)."
      links={[
        { label: 'Pendaftaran Berhasil', route: ROUTES.PENDAFTARAN_BERHASIL },
      ]}
    />
  );
}
