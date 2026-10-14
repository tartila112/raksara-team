// Presensi — Tabel 2.1 no. 17 — mencatat hadir, izin, sakit, alpa per sesi.
// Pemilik: PJ-2. Ganti PlaceholderScreen dengan tampilan sesuai Figma.
import { PlaceholderScreen } from '../../components';
import { ROUTES } from '../../navigation/routes';

export default function PresensiScreen() {
  return (
    <PlaceholderScreen
      title="Presensi"
      owner="PJ-2"
      description="Tabel 2.1 no. 17 — mencatat hadir, izin, sakit, alpa per sesi."
      links={[
        { label: 'Detail Presensi Siswa', route: ROUTES.DETAIL_PRESENSI_SISWA },
        { label: 'Berhasil Disimpan', route: ROUTES.BERHASIL_DISIMPAN },
      ]}
    />
  );
}
