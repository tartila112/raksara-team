// Daftar Siswa — Tabel 2.1 no. 3 — membuat akun siswa (nama, NIS, email, nomor HP, kata sandi).
// Pemilik: PJ-1. Tampilan & logika ada di DaftarForm.
import DaftarForm from './DaftarForm';

export default function DaftarSiswaScreen({ navigation }) {
  return <DaftarForm role="siswa" navigation={navigation} />;
}
