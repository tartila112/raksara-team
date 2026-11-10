# Redesign UI RAKSARA — Catatan untuk Tim

Dokumen ini menjelaskan apa saja yang berubah di redesign UI (branch `redesign/ui`), bagian mana yang **tidak** disentuh, dan apa yang perlu dilakukan supaya kamu bisa lanjut ngoding tanpa error.

Ditulis oleh Amnis (PJ-1). Kalau ada yang bingung, tanya di grup dulu sebelum mengubah file di `src/components/`, `src/theme/`, atau `src/navigation/`.

---

## 1. Ringkasan singkat

- **Semua layar** (siswa, guru, admin) sudah pakai tampilan baru. Gayanya pastel, dengan gradasi ungu → pink → oranye, kartu membulat, dan maskot **Raksa**.
- **Fitur tidak ada yang dihapus.** Alur, tombol, dan data tetap sama. Yang berubah tampilannya, plus beberapa kemudahan (detailnya di bagian 4).
- **Database tidak berubah.** Tidak ada tabel, kolom, migration, atau RLS baru. Semua query di `src/services/` tetap sama, kecuali ada **satu file baru** yang hanya membaca data (`aktivitas.js`).
- **Tidak ada emoji** di aplikasi. Semua ikon memakai Ionicons, atau SVG yang digambar sendiri.
- Ada **efek suara + getar** untuk 4 momen: kumpul tugas, latihan selesai, guru menyimpan data, dan materi ditandai selesai.
- `npx expo lint` hasilnya **0 problems**.

---

## 2. WAJIB dilakukan setelah pull

Ada library baru, jadi langkah ini **harus** dijalankan. Kalau dilewati, aplikasi akan error "Unable to resolve module ...".

```bash
git checkout main
git pull origin main
npm install
npx expo start --clear
```

- `npm install` cukup **sekali** setelah pull. Versi library sudah tercatat di `package.json`, jadi **jangan** install satu-satu pakai `npm install <nama>`.
- `.env` **tidak berubah**. Pakai `.env` yang lama. Jangan pernah commit `.env`, dan jangan pakai key `service_role`.
- Perbarui aplikasi **Expo Go** di HP ke versi terbaru (SDK 58).
- **Jangan** jalankan `npm audit fix --force`, karena bisa menurunkan atau menaikkan versi Expo dan merusak proyek.

### Library yang ditambahkan

Semua dipasang dengan `npx expo install` dan semuanya bisa jalan di Expo Go:

| Library | Dipakai untuk |
| --- | --- |
| `expo-linear-gradient` | latar dan tombol gradasi |
| `react-native-svg` | maskot, logo, ikon peran, sampul topik, cincin progres |
| `expo-font` + `@expo-google-fonts/nunito` | font Nunito |
| `expo-haptics` | getar halus |
| `expo-splash-screen` | splash screen beranimasi |
| `@react-native-community/datetimepicker` | pemilih tanggal & jam (jadwal, tenggat tugas) |

`expo-audio` sudah ada dari awal dan sekarang juga dipakai untuk efek suara.

> Kalau nanti kamu **perlu menambah library**, selalu pakai `npx expo install <nama>`, jangan `npm install <nama>`. Dengan begitu versinya cocok dengan SDK 58.

---

## 3. Yang TIDAK disentuh (aman)

| Bagian | Status |
| --- | --- |
| `supabase/` (migrations, seed) | tidak diubah |
| `src/lib/supabase.js` | tidak diubah |
| `src/services/*.js` (kelas, materi, tugas, administrasi, progres, pustaka, auth) | tidak diubah |
| `src/navigation/routes.js` (nama-nama route) | tidak diubah, semua `ROUTES.X` masih sama |
| `.env` / `.env.example` | tidak diubah |
| Logika simpan/ambil data di tiap layar | tetap sama, hanya tampilannya yang diganti |

Jadi kalau kamu mengerjakan **query atau logika data**, kamu tidak akan bentrok dengan redesign ini.

---

## 4. Yang diubah

### 4.1 Brand, aset, dan konfigurasi

| File | Perubahan |
| --- | --- |
| `app.json` | nama "RAKSARA", warna latar, ikon Android adaptif, plugin `expo-font` dan `expo-splash-screen` |
| `assets/icon.png`, `favicon.png`, `splash-icon.png`, `android-icon-*.png` | ikon aplikasi baru |
| `assets/sounds/*.wav` | **baru**: 4 efek suara (`kirim`, `latihan`, `simpan`, `materi`) |
| `assets/logo.png`, `assets/logo-mark.png`, `assets/illustrations/` | **dihapus**, diganti SVG |
| `App.js` | memuat font Nunito, menahan splash bawaan, lalu menampilkan splash beranimasi (`AppSplash`) |

### 4.2 Tema (`src/theme/`)

- `src/theme/index.js` berisi token warna, gradasi, jarak, radius, ukuran font, **font Nunito** (`fonts.regular`, `fonts.bold`, `fonts.black`, dan lainnya), serta bayangan (`shadow.soft`, `shadow.strong`). **Nama token lama tetap ada**, jadi kode lama tidak rusak.
- `src/theme/tones.js` (**baru**) berisi pasangan warna pastel:
  - `toneFor('Matematika')` selalu memberi warna yang sama untuk mapel yang sama.
  - `ATTENDANCE_TONES` adalah warna untuk status Hadir, Izin, Sakit, dan Alpa.

### 4.3 Komponen bersama (`src/components/`)

Semua diekspor dari `src/components/index.js`, jadi cukup `import { Button, Card } from '../../components';`.

**Komponen baru:**

| Komponen | Fungsi |
| --- | --- |
| `AppSplash` | splash beranimasi saat aplikasi dibuka |
| `Avatar` (+ `initials`) | lingkaran inisial nama |
| `ClassPicker` (+ `classLabel`) | pilih kelas (tampil sebagai kartu kalau kelasnya cuma 1) |
| `DateTimeField` | pemilih tanggal/jam bawaan HP (Android: dialog, iPhone: lembar bawah) |
| `EmptyNote` | teks kosong kecil di dalam kartu |
| `HomeHero` (+ `HeroChip`, `greetingFor`, `todayLabel`) | kartu sapaan di beranda |
| `ProfileButton` | tombol inisial di kanan atas yang membuka Profil |
| `ProgressRing` | cincin progres (persen di tengah) |
| `QuickActions` | baris pintasan di beranda |
| `RoleArt` | gambar peran siswa / guru / admin |
| `ScheduleItem` | baris jadwal ala timeline |
| `SectionHeader` | judul bagian + tombol "Lihat semua" |
| `Sparkle` | bintang hiasan (bisa berkedip) |
| `StatTile` | kotak angka kecil (ikon + angka + label) |
| `TabBar` | bilah tab bawah yang melayang |
| `TopicCover` | sampul topik Pustaka; gambarnya otomatis menyesuaikan kata di judul |

**Komponen yang diubah:** `Screen` (latar gradasi + prop `footer`), `ScreenHeader`, `StepHeader`, `Mascot` (maskot Raksa), `Illustration` (sekarang SVG), `PlaceholderScreen`, serta komponen dasar lain seperti `Button`, `Card`, `AppTextInput`, `Badge`, `InfoBox`, `EmptyState`, `LoadingView`, `ProgressBar`, dan `Logo`. **Props lamanya tetap sama.**

### 4.4 Navigasi & konteks (`src/navigation/`, `src/context/`)

- `src/navigation/options.js` (**baru**) berisi `navigationTheme`, `stackScreenOptions`, dan `tabNavigatorProps`, yang dipakai semua stack.
- `AuthStack`, `SiswaStack`, `GuruStack`, `AdminStack`, dan `RootNavigator` sekarang memakai opsi itu, plus `TabBar` dan `ProfileButton`. **Nama route tidak berubah.**
- Header disembunyikan di layar beranda (dashboard punya kartu sapaan sendiri).
- `AuthContext.js`: **mode pratinjau dihapus**, termasuk tombol "pratinjau" di halaman awal. Sisanya (sesi, profil, role) sama.
- `src/hooks/useTeachingClass.js` sekarang juga mengembalikan `setClassId`.

### 4.5 Layar (`src/screens/`)

| Modul | Layar | Catatan |
| --- | --- | --- |
| `auth` | PilihPeran, Login, DaftarForm, BerhasilLayout, Profil | Login pakai tab Siswa/Guru, error tampil di kotak merah |
| `kelas` | KelolaKelas, AnggotaKelas, GabungKelas, BuatKelas, KelasBerhasilDibuat, BerhasilBergabung | kode kelas tampil di kartu gradasi + tombol Bagikan |
| `materi` | DaftarMateri, DetailMateri, VideoMateri, KelolaMateri, TambahMateri, MateriParts | progres materi dalam cincin, kartu "Lanjutkan belajar" |
| `tugas` | semua (11 layar + TugasParts) | lihat catatan di bawah tabel |
| `administrasi` | Presensi, DetailPresensiSiswa, Jadwal, KelolaJadwal, Pengumuman, BuatPengumuman | Presensi: tombol Simpan menempel di bawah + "Semua hadir"; jam jadwal pakai pemilih jam |
| `progres` | DashboardSiswa, DashboardGuru, Progres, Rekap | beranda baru; aktivitas mingguan diambil dari `services/aktivitas.js` (**baru**, hanya membaca data) |
| `pustaka` | semua (11 layar + PustakaParts) | sampul topik, rak 2 kolom, Raksa di beranda Pustaka, pemutar audio baru |
| `common` | BerhasilDisimpan | dulu placeholder, sekarang layar konfirmasi yang bisa dipakai ulang |

Catatan untuk modul `tugas`:
- **Tenggat di Buat Tugas sekarang pakai pemilih tanggal & jam**, tidak perlu mengetik "dd/mm/yyyy" lagi.
- Kunci jawaban di Tambah Soal dipilih dengan mengetuk huruf A/B/C/D.
- Di Latihan Soal ada baris nomor soal untuk loncat ke soal mana saja.

### 4.6 Efek suara (`src/lib/feedback.js`, baru)

```js
import { playFeedback } from '../../lib/feedback';

playFeedback('kirim');   // siswa mengumpulkan tugas
playFeedback('latihan'); // latihan soal dikumpulkan
playFeedback('simpan');  // guru menyimpan data
playFeedback('materi');  // materi ditandai selesai
```

Fungsi ini memutar suara dan getar sekaligus, dan **tidak pernah melempar error** (kalau gagal, ya diam saja). Saat ini sudah dipasang di: DetailTugas, LatihanSoal, LatihanPustaka, MateriPustaka, MateriParts, VideoMateri, Presensi, BuatPengumuman, KelolaJadwal, TambahMateri, BuatTugas, dan DetailPenilaian.

Kalau mode senyap HP sedang aktif, suara tidak keluar dan yang terasa cuma getarnya. Ini memang normal.

---

## 5. Akun admin (Pengelola Materi)

Akun admin **tidak bisa** dibuat dari layar Daftar. Buatnya lewat dashboard Supabase:

1. Pastikan `supabase/migrations/005_pustaka.sql` sudah pernah dijalankan di SQL Editor.
2. Buka **Authentication → Users → Add user → Create new user**.
   - Email: bebas (tidak perlu email asli), misalnya `admin.namakamu@raksara.test`.
   - Password: bebas, lalu catat.
   - **Centang "Auto Confirm User".**
3. Buka **SQL Editor**, ganti emailnya, lalu Run:

   ```sql
   insert into public.profiles (id, role, full_name)
   select id, 'admin', 'Tim Raksara' from auth.users where email = 'EMAIL_ADMIN_KAMU'
   on conflict (id) do update set role = 'admin', full_name = excluded.full_name;
   ```

4. Cek apakah berhasil:

   ```sql
   select u.email, u.email_confirmed_at, p.role
   from auth.users u left join public.profiles p on p.id = u.id
   where u.email = 'EMAIL_ADMIN_KAMU';
   ```

   Hasil yang benar: `role` = `admin` dan `email_confirmed_at` terisi.
5. Di aplikasi, buka **Pilih Peran → Pengelola Materi**, lalu login dengan email tadi.

**Kesalahan yang paling sering:**

| Gejala | Penyebab | Solusi |
| --- | --- | --- |
| "Profil akun tidak ditemukan" | email di SQL langkah 3 beda dengan email akun, jadi `role` masih NULL | jalankan ulang langkah 3 dengan email yang **persis sama** |
| "Akun ini bukan akun Pengelola Materi" | login lewat pilihan Siswa/Guru | kembali ke Pilih Peran, lalu pilih **Pengelola Materi** |
| Tidak bisa login sama sekali | lupa centang Auto Confirm | Users → titik tiga → Confirm email (atau buat ulang akunnya) |

Alur mengisi Pustaka:
1. **Buat Topik** (otomatis tersimpan sebagai draf).
2. Tambahkan video, audio, atau modul, plus soal latihannya.
3. Tekan **Terbitkan**.

Topik yang masih draf hanya terlihat oleh admin.

---

## 6. Aturan kalau mau lanjut ngoding (biar tampilannya konsisten & tidak error)

### 6.1 Kerangka layar

Selalu bungkus layar dengan `Screen`:

```js
import { Button, Card, InfoBox, Screen } from '../../components';

<Screen edges={['bottom']} footer={<Button title="Simpan" icon="checkmark" onPress={save} />}>
  ...isi layar...
</Screen>
```

Nilai `edges` tergantung jenis layarnya:

| Jenis layar | `edges` |
| --- | --- |
| Layar di dalam **tab** | `edges={[]}` |
| Layar **stack yang punya header** | `edges={['bottom']}` |
| Layar **tanpa header** (pakai `StepHeader`) | biarkan default |

`footer` dipakai untuk tombol yang harus selalu terlihat di bawah layar.

### 6.2 Gaya

- **Font:** pakai `fontFamily: fonts.bold` (atau `fonts.black`, `fonts.semibold`, dan seterusnya). **Jangan** pakai `fontWeight`, karena font Nunito tidak ikut tebal dan di Android tampilannya bisa aneh.
- **Warna, jarak, dan radius:** selalu ambil dari `src/theme`. Jangan menulis kode warna langsung kalau tokennya sudah ada.
- **Tanpa emoji.** Untuk ikon, pakai `<Ionicons name="..." />` dari `@expo/vector-icons`.
- **Pesan error:** pakai `<InfoBox tone="rose" message={error} />`.
- **Data kosong:** pakai `<EmptyState title="..." message="..." mood="think" />`. Pilihan `mood`: `happy`, `wink`, `celebrate`, `sad`, `think`.
- **Pilih kelas:** pakai `ClassPicker`. **Pilih tanggal/jam:** pakai `DateTimeField`, jangan input teks.

### 6.3 Jebakan React Native 0.88 yang sudah ketemu

| Jangan | Pakai ini |
| --- | --- |
| `StyleSheet.absoluteFillObject` (sudah dihapus di RN 0.88) | `{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }` (sebagai `style={StyleSheet.absoluteFill}` masih boleh) |
| `ScrollView horizontal` tanpa `flexGrow: 0` | tambahkan `style={{ flexGrow: 0 }}`; kalau tidak, ScrollView melar dan muncul ruang kosong besar di bawahnya |
| Kartu dengan `shadow` **dan** `overflow: 'hidden'` di View yang sama | di iPhone bayangannya hilang. Pakai 2 View: luar = shadow + radius, dalam = `overflow: 'hidden'` + radius |
| `id` gradasi SVG yang ditulis manual (mis. `id="grad"`) | `useId()` supaya unik, karena id kembar membuat gambar hilang |
| Mengubah bayangan/ukuran `TextInput` saat fokus | ubah **warna** border saja; mengubah bayangan membuat keyboard tertutup sendiri |

### 6.4 Lint `react-hooks/set-state-in-effect`

Lint akan **error** kalau di dalam `useEffect` kamu memanggil fungsi yang langsung melakukan `setState`. Polanya begini:

```js
// SALAH: lint error
useEffect(() => {
  load(); // load() memanggil setData(...)
}, [load]);

// BENAR: setState hanya di dalam .then/.catch
useEffect(() => {
  let active = true;
  getSomething(id)
    .then((result) => active && setData(result))
    .catch((e) => active && setError(e.message));
  return () => {
    active = false;
  };
}, [id, attempt]); // attempt = angka yang dinaikkan tombol "Coba lagi"
```

Untuk data yang perlu dimuat ulang setiap kali layar dibuka, pakai `useFocusEffect(useCallback(() => { load(); }, [load]))` seperti di layar-layar yang sudah ada. Pola ini lolos lint.

---

## 7. Alur kerja kalau mau lanjut

```bash
git checkout main
git pull origin main
npm install
git checkout -b feature/nama-pekerjaan   # contoh: feature/notifikasi-tugas

# ... kerjakan ...
npx expo lint                            # harus 0 problems
git add src/screens/<modulmu>
git commit -m "feat(modul): deskripsi singkat"
git push -u origin feature/nama-pekerjaan
```

Lalu buat Pull Request di GitHub dan minta satu orang review.

Format commit: `feat` · `fix` · `style` · `refactor` · `docs` · `chore` · `db`.

**Sebelum PR, cek:**

- [ ] `npx expo lint` = 0 problems
- [ ] Sudah dicoba di Expo Go: login siswa, guru, dan (kalau menyentuh Pustaka) admin
- [ ] Tidak ada emoji baru
- [ ] Font memakai `fonts.*`, bukan `fontWeight`
- [ ] `.env` tidak ikut ter-commit

**Kalau perlu mengubah komponen bersama** (`src/components/`, `src/theme/`, `src/navigation/`), kabari Amnis dulu, karena perubahan di sana berpengaruh ke semua layar.

---

## 8. Masalah umum

| Gejala | Solusi |
| --- | --- |
| `Unable to resolve module expo-linear-gradient` (atau library lain) | `npm install`, lalu `npx expo start --clear` |
| Font terlihat seperti font sistem biasa | `npx expo start --clear`; pastikan `App.js` versi terbaru (memuat font Nunito) |
| Tampilan masih versi lama setelah pull | `npx expo start --clear`, lalu tutup dan buka lagi Expo Go |
| Konflik di `package-lock.json` | ambil versi dari `main`, jalankan `npm install`, lalu commit |
| Suara tidak keluar | matikan mode senyap HP, naikkan volume |
| Pemilih tanggal tidak muncul di web | memang tidak didukung di web; tes di HP |
| Ruang kosong besar di bawah baris filter | tambahkan `flexGrow: 0` di style `ScrollView horizontal` |
| Lint error `set-state-in-effect` | ikuti pola di bagian 6.4 |
| `Could not find the function ... without parameters` | parameter yang dikirim ke RPC `undefined`; biasanya layar dibuka tanpa `route.params` yang dibutuhkan, atau isi file tertukar saat menempel kode |
| Cek kesehatan proyek | `npx expo-doctor` |

---

Selamat ngoding! Kalau ada yang error, kirim screenshot pesan errornya plus nama file yang terakhir kamu ubah ke grup.
