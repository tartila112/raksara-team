// Detail Penilaian — Tabel 2.1 no. 22 — memeriksa berkas, memberi nilai dan umpan balik.
// Pemilik: PJ-3. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function DetailPenilaianScreen() {
  return (
    <PlaceholderScreen
      title="Detail Penilaian"
      owner="PJ-3"
      description="Tabel 2.1 no. 22 — memeriksa berkas, memberi nilai dan umpan balik."
      links={[
        { label: 'Berhasil Disimpan', route: ROUTES.BERHASIL_DISIMPAN },
      ]}
    />
  );
}
