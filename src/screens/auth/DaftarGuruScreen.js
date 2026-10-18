// Daftar Guru — Tabel 2.1 no. 4 — membuat akun guru (nama, NIP, email, nomor HP, kata sandi).
// Pemilik: PJ-1. Tampilan & logika ada di DaftarForm.
import DaftarForm from './DaftarForm';

export default function DaftarGuruScreen({ navigation }) {
  return <DaftarForm role="guru" navigation={navigation} />;
}
