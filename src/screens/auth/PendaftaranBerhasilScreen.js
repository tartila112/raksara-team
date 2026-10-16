// Pendaftaran Berhasil — Konfirmasi akun berhasil dibuat, lalu tombol masuk.
// Pemilik: PJ-1. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function PendaftaranBerhasilScreen() {
  return (
    <PlaceholderScreen
      title="Pendaftaran Berhasil"
      owner="PJ-1"
      description="Konfirmasi akun berhasil dibuat, lalu tombol masuk."
      links={[
        { label: 'Login', route: ROUTES.LOGIN },
      ]}
    />
  );
}
