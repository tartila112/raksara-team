// Tambah Soal Latihan — Tabel 2.1 no. 25 — membuat soal pilihan ganda dan kunci jawaban.
// Pemilik: PJ-3. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function TambahSoalScreen() {
  return (
    <PlaceholderScreen
      title="Tambah Soal Latihan"
      owner="PJ-3"
      description="Tabel 2.1 no. 25 — membuat soal pilihan ganda dan kunci jawaban."
      links={[
        { label: 'Berhasil Disimpan', route: ROUTES.BERHASIL_DISIMPAN },
      ]}
    />
  );
}
