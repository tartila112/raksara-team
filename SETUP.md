# Setup Proyek RAKSARA

Panduan menyiapkan proyek RAKSARA di laptop masing-masing, mengenal struktur folder, dan mulai mengerjakan modul.

Stack: Expo SDK 57 (React Native, JavaScript) · React Navigation 7 · Supabase.

---

## 1. Prasyarat

Pasang dulu di laptop:

| Kebutuhan | Keterangan |
| --- | --- |
| [Node.js](https://nodejs.org) versi LTS | Cek dengan `node -v` |
| [Git](https://git-scm.com) | Cek dengan `git --version` |
| [VS Code](https://code.visualstudio.com) | Editor yang disepakati tim |
| Aplikasi **Expo Go** di HP | Dari Play Store / App Store, atau gunakan Android Emulator |
| Akun GitHub | Sudah diundang ke repo tim |

Atur identitas Git (sekali saja) supaya commit tercatat atas namamu:

```bash
git config --global user.name "Nama Lengkap"
git config --global user.email "email-akun-github@contoh.com"
```

---

## 2. Clone dan install

```bash
git clone https://github.com/tartila112/raksara-team.git raksara
cd raksara
git checkout develop
npm install
```

> Jika repo sudah dipindah ke organization, ganti URL di atas dengan alamat barunya, atau jalankan
> `git remote set-url origin <url-baru>` pada clone yang sudah ada.

Proyek ini memakai **npm** (ada `package-lock.json`). Jangan memakai yarn, pnpm, atau bun.

---

## 3. Isi file `.env`

```bash
cp .env.example .env
```

Buka `.env`, lalu isi dua nilai yang dibagikan PJ-2 lewat chat pribadi:

```
EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxx
```

Aturan:

- `.env` **tidak boleh di-commit**. File ini sudah tercantum di `.gitignore`.
- Yang boleh diisi hanya **publishable/anon key**. Jangan pernah memakai `service_role`/secret key di aplikasi.
- Setelah mengubah `.env`, jalankan ulang dengan `npx expo start --clear`.

Belum punya nilainya? Aplikasi tetap bisa dibuka. Login memang belum berfungsi, tetapi tampilan bisa dikerjakan lewat **mode pratinjau** (langkah 4).

---

## 4. Jalankan aplikasi

```bash
npx expo start
```

- Pindai QR code dengan **Expo Go** (Android) atau kamera (iOS). HP dan laptop harus berada di Wi-Fi yang sama.
- Wi-Fi kampus memblokir koneksi? Jalankan `npx expo start --tunnel`.
- Memakai emulator Android? Tekan `a` di terminal.

**Mode pratinjau (khusus pengembangan).** Di layar Pilih Peran ada tombol *Pratinjau sebagai Siswa* dan *Pratinjau sebagai Guru*. Tombol ini membuka seluruh tab dan layar tanpa login, jadi tampilan bisa dikerjakan sebelum modul login dan database selesai. Untuk keluar, buka layar Profil lalu tekan *Keluar dari pratinjau*. Tombol pratinjau otomatis hilang di build rilis.

---

## 5. Struktur folder

```
raksara/
├── App.js                         # hanya membungkus AuthProvider + RootNavigator (PJ-1)
├── SETUP.md                       # panduan ini
├── .env.example                   # contoh variabel lingkungan
├── src/
│   ├── lib/supabase.js            # client Supabase (PJ-2)
│   ├── context/AuthContext.js     # sesi login, profil, role, mode pratinjau (PJ-1)
│   ├── navigation/                # PJ-1
│   │   ├── routes.js              # SEMUA nama rute — pakai ROUTES.X
│   │   ├── RootNavigator.js       # belum login → Auth, siswa → SiswaStack, guru → GuruStack
│   │   ├── AuthStack.js           # Pilih Peran, Login, Daftar, Pendaftaran Berhasil
│   │   ├── SiswaStack.js          # tab Beranda/Materi/Tugas/Progres + layar detail
│   │   └── GuruStack.js           # tab Beranda/Kelas/Materi/Tugas/Presensi + layar detail
│   ├── theme/index.js             # warna, spacing, radius, ukuran font dari Figma (PJ-4)
│   ├── components/                # komponen bersama (PJ-4)
│   │   ├── Button.js, AppTextInput.js, Card.js
│   │   ├── ScreenHeader.js, EmptyState.js, LoadingView.js
│   │   ├── PlaceholderScreen.js   # kerangka sementara, hapus pemakaiannya saat layar dikerjakan
│   │   └── index.js               # import { Button, Card } from '../../components'
│   ├── services/                  # query Supabase per modul
│   │   ├── kelas.js               # PJ-1
│   │   ├── materi.js              # PJ-4
│   │   ├── tugas.js               # PJ-3
│   │   ├── administrasi.js        # PJ-2
│   │   └── progres.js             # PJ-5
│   └── screens/
│       ├── auth/                  # PilihPeran, Login, DaftarSiswa, DaftarGuru, PendaftaranBerhasil, Profil (PJ-1)
│       ├── kelas/                 # GabungKelas, KelolaKelas, AnggotaKelas (PJ-1)
│       ├── materi/                # DaftarMateri, DetailMateri, VideoMateri, KelolaMateri, TambahMateri (PJ-4)
│       ├── tugas/                 # DaftarTugas, DetailTugas, TugasTerkumpul, DetailNilaiTugas,
│       │                          # LatihanSoal, HasilLatihan, PilihTugasPenilaian, DaftarPengumpulan,
│       │                          # DetailPenilaian, BuatTugas, TambahSoal (PJ-3)
│       ├── administrasi/          # Presensi, DetailPresensiSiswa, Jadwal, KelolaJadwal,
│       │                          # Pengumuman, BuatPengumuman (PJ-2)
│       ├── progres/               # DashboardSiswa, Progres, DashboardGuru, Rekap (PJ-5)
│       └── common/                # BerhasilDisimpan (PJ-4)
└── supabase/                      # PJ-2
    ├── migrations/
    │   ├── 001_init_schema.sql    # 12 tabel (11 proposal + questions)
    │   ├── 002_rls.sql            # Row Level Security
    │   └── 003_storage.sql        # bucket materials & submissions
    └── seed.sql                   # data contoh untuk pengujian
```

Setiap file layar sudah ada dan menampilkan `PlaceholderScreen` berisi judul, penanggung jawab, fungsi layar (merujuk Tabel 2.1 proposal), dan tombol menuju layar berikutnya. Tugasmu adalah mengganti isi layar milikmu dengan tampilan asli.

### Aturan kepemilikan file

| File / folder | Hanya diubah oleh | Pihak lain yang perlu perubahan |
| --- | --- | --- |
| `App.js`, `src/navigation/`, `src/context/` | PJ-1 | Minta di grup atau buat PR kecil, review oleh PJ-1 |
| `src/theme/`, `src/components/` | PJ-4 | Minta komponen baru ke PJ-4 |
| `src/lib/supabase.js`, `supabase/` | PJ-2 | Perubahan skema diajukan ke PJ-2 |
| `src/screens/<modul>/`, `src/services/<modul>.js` | PJ modul tersebut | — |
| `package.json` | Siapa pun | Umumkan di grup sebelum menambah paket |

---

## 6. Cara mengerjakan layar

1. Buka file layarmu, misalnya `src/screens/tugas/DetailTugasScreen.js`.
2. Ganti `PlaceholderScreen` dengan tampilan sesuai Figma. Pakai komponen dan token dari `src/components` dan `src/theme`, bukan warna atau ukuran yang ditulis langsung.
3. Ambil data lewat fungsi di `src/services/<modul>.js`. Layar tidak memanggil `supabase` secara langsung.
4. Berpindah layar dengan nama dari `routes.js`:

```js
import { ROUTES } from '../../navigation/routes';

// di dalam komponen layar ({ navigation, route })
navigation.navigate(ROUTES.DETAIL_TUGAS, { assignmentId: item.id });

// di layar tujuan
const { assignmentId } = route.params;
```

5. Sediakan tampilan untuk tiga kondisi: memuat (`LoadingView`), kosong (`EmptyState`), dan gagal.

**Menambah layar baru:**

1. Tambahkan nama rute di `src/navigation/routes.js`.
2. Buat file layarnya di folder modul.
3. Daftarkan layar di `SiswaStack.js` dan/atau `GuruStack.js`.
4. Langkah 1 dan 3 menyentuh file PJ-1, jadi kirim lewat PR kecil tersendiri dan minta PJ-1 me-review.

**Menambah paket:** selalu gunakan `npx expo install <paket>`, bukan `npm install`, supaya versinya cocok dengan SDK 57. Pilih modul resmi Expo jika ada (cek [docs.expo.dev/versions/v57.0.0](https://docs.expo.dev/versions/v57.0.0/)), lalu pastikan paket tersebut berjalan di Expo Go.

---

## 7. Setup Supabase (khusus PJ-2, sekali)

1. Buat project di [supabase.com](https://supabase.com), region Southeast Asia (Singapore).
2. Undang anggota lain lewat **Organization → Team**.
3. Salin **Project URL** dan **Publishable key** dari **Project Settings → API Keys**, lalu bagikan ke grup lewat chat pribadi.
4. Lengkapi file `supabase/migrations/001`–`003`, lalu jalankan berurutan di **SQL Editor**.
5. Buat akun contoh di **Authentication → Users**, lalu jalankan `supabase/seed.sql`.
6. Setiap perubahan skema berikutnya dibuat sebagai file baru (`004_...sql`). File lama jangan diedit.

### Pustaka Materi & akun Pengelola Materi

Pustaka Materi berisi materi umum (mis. Sistem Operasi) berupa video, audio, modul, dan latihan soal. Semua siswa dan guru yang sudah login bisa mempelajarinya tanpa bergabung ke kelas. Materinya diunggah oleh peran ketiga, `admin` (Pengelola Materi).

1. Jalankan `supabase/migrations/005_pustaka.sql` di SQL Editor (setelah 001–004).
2. Buat akun pengelola di **Authentication → Users → Add user** (email + password, centang *Auto Confirm User*).
3. Jadikan akun itu admin:

   ```sql
   insert into public.profiles (id, role, full_name)
   select id, 'admin', 'Tim Raksara' from auth.users where email = 'admin@raksara.id'
   on conflict (id) do update set role = 'admin', full_name = excluded.full_name;
   ```

4. Di aplikasi: **Pilih Peran → Pengelola Materi**, masuk dengan email tersebut.

Akun admin tidak bisa dibuat lewat layar Daftar. Alur mengisi pustaka: buat topik (tersimpan sebagai draf), lalu tambah video/audio/modul dan latihan soal, lalu **Terbitkan**. Topik draf hanya terlihat oleh pengelola. Siswa membuka pustaka dari tab **Pustaka**, guru dari pintasan **Pustaka Materi** di Beranda. Kode layarnya ada di `src/screens/pustaka/` dan query-nya di `src/services/pustaka.js`.

`AuthContext` membaca tabel `profiles` dengan `id` = id pengguna Auth, lalu memakai kolom `role` (`'siswa'` atau `'guru'`) untuk memilih navigator. Pastikan nama kolom dan nilainya sesuai.

---

## 8. Alur Git harian

`main` dan `develop` tidak boleh di-push langsung. Semua perubahan masuk lewat Pull Request.

```bash
git checkout develop
git pull origin develop                      # ambil versi terbaru dulu
git checkout -b feature/tugas-detail-tugas   # satu branch per pekerjaan

# ... kerjakan, lalu commit kecil-kecil ...
git add src/screens/tugas
git commit -m "feat(tugas): tampilan detail tugas siswa"

git pull origin develop                      # sinkronkan sebelum push
git push -u origin feature/tugas-detail-tugas
```

Lalu buat PR ke `develop` di GitHub, isi `Closes #<nomor issue>`, dan minta satu anggota me-review.

Format commit: `feat` · `fix` · `style` · `refactor` · `docs` · `chore` · `db`, contohnya `fix(akun): login gagal saat NIS diawali 0`.

---

## 9. Masalah umum

| Gejala | Solusi |
| --- | --- |
| Peringatan `.env belum diisi` | Salin `.env.example` ke `.env`, isi nilainya, lalu `npx expo start --clear` |
| QR tidak tersambung / loading terus | Pastikan satu Wi-Fi, atau jalankan `npx expo start --tunnel` |
| Error modul tidak ditemukan setelah `git pull` | Jalankan `npm install` (ada paket baru dari anggota lain) |
| Tampilan aneh setelah ganti `.env` atau pull | `npx expo start --clear` |
| Konflik di `package-lock.json` | Ambil versi `develop`, jalankan ulang `npx expo install <paket>`, lalu commit |
| Expo Go bilang versi SDK tidak cocok | Perbarui aplikasi Expo Go di HP ke versi terbaru |
| Cek kesehatan proyek | `npx expo-doctor` |
