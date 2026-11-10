// Pendaftaran Berhasil — Konfirmasi akun berhasil dibuat, lalu tombol masuk.
// Pemilik: PJ-1.
// route.params: { role: 'siswa' | 'guru', needsConfirmation: boolean }
import { ROUTES } from '../../navigation/routes';
import BerhasilLayout from './BerhasilLayout';

export default function PendaftaranBerhasilScreen({ navigation, route }) {
  const role = route.params?.role ?? 'siswa';
  const needsConfirmation = route.params?.needsConfirmation ?? false;
  const idLabel = role === 'siswa' ? 'NIS' : 'NIP';

  return (
    <BerhasilLayout
      showLogo={role === 'guru'}
      title="Pendaftaran Berhasil"
      subtitle="Akun berhasil dibuat!"
      cardText={`Akun ${role} siap digunakan`}
      body={
        needsConfirmation
          ? `Kami mengirim link konfirmasi ke emailmu. Buka link tersebut, lalu masuk dengan ${idLabel}/email dan kata sandi.`
          : `Akun ${role} berhasil dibuat. Gunakan ${idLabel}/email dan kata sandi untuk masuk.`
      }
      buttonTitle={`Masuk sebagai ${role === 'siswa' ? 'Siswa' : 'Guru'}`}
      onPress={() =>
        navigation.reset({
          index: 1,
          routes: [{ name: ROUTES.PILIH_PERAN }, { name: ROUTES.LOGIN, params: { role } }],
        })
      }
    />
  );
}
