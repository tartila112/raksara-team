// Login — Tabel 2.1 no. 2 — masuk dengan NIS/NIP atau email dan kata sandi.
// Pemilik: PJ-1. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function LoginScreen() {
  return (
    <PlaceholderScreen
      title="Login"
      owner="PJ-1"
      description="Tabel 2.1 no. 2 — masuk dengan NIS/NIP atau email dan kata sandi."
      links={[
        { label: 'Daftar Siswa', route: ROUTES.DAFTAR_SISWA },
        { label: 'Daftar Guru', route: ROUTES.DAFTAR_GURU },
      ]}
    />
  );
}
