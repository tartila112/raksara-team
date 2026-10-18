-- 001_init_schema.sql — Pemilik: PJ-2
-- DRAF untuk didiskusikan PJ-1 & PJ-2. Setelah disepakati dan dijalankan di Supabase,
-- file ini menjadi SATU-SATUNYA acuan nama tabel, kolom, dan nilai pilihan.
--
-- 12 tabel: 11 tabel dari proposal (Tabel 2.2 & 2.3) + questions (soal pilihan ganda).
--
-- Konvensi:
--   * Nama tabel & kolom: bahasa Inggris, snake_case.
--   * Nilai pilihan (role, tipe, status): bahasa Indonesia, huruf kecil semua.
--   * Primary key: uuid. Waktu: timestamptz (tersimpan UTC, tampilkan WIB di aplikasi).
--   * FK pakai ON DELETE CASCADE, kecuali assignments.material_id → ON DELETE SET NULL.
--   * Unique gabungan di tabel penghubung: class_members, material_progress, submissions, attendance_records.
--   * Status yang bisa dihitung (sudah dikumpulkan? terlambat? sudah dinilai?) TIDAK disimpan
--     sebagai kolom, supaya tetap 3NF dan tidak pernah tidak sinkron. Lihat catatan di submissions.
--   * Perubahan skema berikutnya = file baru (004_..., 005_...). Jangan edit file ini setelah dijalankan.
--
-- PENTING: setelah file ini dijalankan, 002_rls.sql WAJIB dijalankan juga. Tanpa RLS,
-- semua tabel bisa dibaca & diubah siapa pun yang punya publishable key.
--
-- Nilai pilihan (salin persis, huruf kecil):
--   profiles.role              'siswa' | 'guru'
--   materials.type             'gambar' | 'video' | 'modul'
--   assignments.type           'tugas' | 'latihan'
--   attendance_records.status  'hadir' | 'izin' | 'sakit' | 'alpa'
--   schedules.day_of_week      1 = Senin ... 7 = Minggu


-- =====================================================================
-- Fungsi bantu: kode kelas acak 6 karakter (tanpa huruf/angka yang mirip: I, O, 0, 1)
-- =====================================================================
create or replace function public.generate_class_code()
returns text
language plpgsql
as $$
declare
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code  text;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(chars, 1 + floor(random() * length(chars))::int, 1);
    end loop;
    exit when not exists (select 1 from public.classes where class_code = code);
  end loop;
  return code;
end;
$$;


-- =====================================================================
-- 1. profiles — data pengguna (R1: 1:1 dengan auth.users)
-- =====================================================================
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        text not null check (role in ('siswa', 'guru')),
  full_name   text not null,
  nis         text unique,          -- text, bukan angka: NIS bisa diawali 0
  nip         text unique,
  class_name  text,                 -- kelas sekolah siswa, mis. 'XI RPL 1' (bukan kelas di aplikasi)
  avatar_url  text,
  created_at  timestamptz not null default now(),
  constraint profiles_identity_check check (
    (role = 'siswa' and nis is not null) or
    (role = 'guru'  and nip is not null)
  )
);


-- =====================================================================
-- 2. classes — kelas yang dibuat guru (R2)
-- =====================================================================
create table public.classes (
  id           uuid primary key default gen_random_uuid(),
  teacher_id   uuid not null references public.profiles (id) on delete cascade,
  name         text not null,       -- mis. 'XI RPL 1 — Jaringan Dasar'
  subject      text not null,       -- mata pelajaran
  description  text,
  class_code   text not null unique default public.generate_class_code(),
  created_at   timestamptz not null default now()
);


-- =====================================================================
-- 3. class_members — siswa ⇄ kelas (R3, R4)
-- =====================================================================
create table public.class_members (
  id          uuid primary key default gen_random_uuid(),
  class_id    uuid not null references public.classes (id) on delete cascade,
  student_id  uuid not null references public.profiles (id) on delete cascade,
  joined_at   timestamptz not null default now(),
  unique (class_id, student_id)
);


-- =====================================================================
-- 4. materials — materi ajar (R5)
-- =====================================================================
create table public.materials (
  id           uuid primary key default gen_random_uuid(),
  class_id     uuid not null references public.classes (id) on delete cascade,
  title        text not null,
  description  text,
  type         text not null check (type in ('gambar', 'video', 'modul')),
  file_url     text not null,       -- path di bucket 'materials', atau URL penuh (mis. YouTube) untuk video
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);


-- =====================================================================
-- 5. material_progress — siswa ⇄ materi (R6, R7)
-- =====================================================================
create table public.material_progress (
  id            uuid primary key default gen_random_uuid(),
  material_id   uuid not null references public.materials (id) on delete cascade,
  student_id    uuid not null references public.profiles (id) on delete cascade,
  is_completed  boolean not null default false,
  completed_at  timestamptz,
  unique (material_id, student_id)
);


-- =====================================================================
-- 6. assignments — tugas & latihan (R8, R9)
-- =====================================================================
create table public.assignments (
  id              uuid primary key default gen_random_uuid(),
  class_id        uuid not null references public.classes (id) on delete cascade,
  material_id     uuid references public.materials (id) on delete set null,  -- opsional (R9)
  title           text not null,
  description     text,
  type            text not null check (type in ('tugas', 'latihan')),
  deadline        timestamptz,      -- boleh kosong untuk latihan tanpa tenggat
  max_score       numeric(5, 2) not null default 100 check (max_score > 0),
  attachment_url  text,             -- lampiran dari guru, path di bucket 'materials'
  created_at      timestamptz not null default now()
);


-- =====================================================================
-- 7. questions — soal pilihan ganda untuk assignments bertipe 'latihan' (tambahan)
-- =====================================================================
-- options berupa array JSON, contoh:
--   [{"key":"A","text":"Router"},{"key":"B","text":"Switch"},{"key":"C","text":"Hub"},{"key":"D","text":"Modem"}]
-- correct_option berisi salah satu key, mis. 'B'.
-- Siswa TIDAK boleh membaca correct_option & explanation sebelum mengumpulkan (diatur di 002_rls.sql).
create table public.questions (
  id              uuid primary key default gen_random_uuid(),
  assignment_id   uuid not null references public.assignments (id) on delete cascade,
  question_text   text not null,
  options         jsonb not null check (jsonb_typeof(options) = 'array'),
  correct_option  text not null,
  explanation     text,             -- pembahasan, tampil di Hasil Latihan
  points          numeric(5, 2) not null default 1 check (points > 0),  -- bobot soal
  sort_order      integer not null default 0
);


-- =====================================================================
-- 8. submissions — siswa ⇄ tugas: jawaban, nilai, umpan balik (R10, R11)
-- =====================================================================
-- Status dihitung, tidak disimpan:
--   belum mengumpulkan → tidak ada baris untuk (assignment_id, student_id)
--   menunggu dinilai   → ada baris, score IS NULL
--   sudah dinilai      → score IS NOT NULL
--   terlambat          → submitted_at > assignments.deadline
-- Satu siswa hanya punya satu submission per tugas. Untuk "ulangi latihan", lakukan upsert
-- (timpa baris yang sama), bukan insert baris baru.
create table public.submissions (
  id             uuid primary key default gen_random_uuid(),
  assignment_id  uuid not null references public.assignments (id) on delete cascade,
  student_id     uuid not null references public.profiles (id) on delete cascade,
  file_url       text,              -- tipe 'tugas': path file jawaban di bucket 'submissions'
  answers        jsonb,             -- tipe 'latihan': {"<question_id>": "B", ...}
  score          numeric(5, 2) check (score >= 0),
  feedback       text,
  submitted_at   timestamptz not null default now(),
  graded_at      timestamptz,
  unique (assignment_id, student_id)
);


-- =====================================================================
-- 9. schedules — jadwal pelajaran mingguan (R12)
-- =====================================================================
-- Mata pelajaran tidak disimpan di sini; ambil dari classes.subject.
create table public.schedules (
  id           uuid primary key default gen_random_uuid(),
  class_id     uuid not null references public.classes (id) on delete cascade,
  day_of_week  smallint not null check (day_of_week between 1 and 7),  -- 1 = Senin
  start_time   time not null,
  end_time     time not null,
  room         text,
  check (end_time > start_time)
);


-- =====================================================================
-- 10. announcements — pengumuman kelas (R13, R14)
-- =====================================================================
create table public.announcements (
  id          uuid primary key default gen_random_uuid(),
  class_id    uuid not null references public.classes (id) on delete cascade,
  author_id   uuid not null references public.profiles (id) on delete cascade,
  title       text not null,
  content     text not null,
  created_at  timestamptz not null default now()
);


-- =====================================================================
-- 11. attendance_sessions — pertemuan yang dicatat presensinya (R15)
-- =====================================================================
create table public.attendance_sessions (
  id              uuid primary key default gen_random_uuid(),
  class_id        uuid not null references public.classes (id) on delete cascade,
  session_date    date not null default current_date,
  meeting_number  integer not null check (meeting_number > 0),
  topic           text,
  created_at      timestamptz not null default now(),
  unique (class_id, meeting_number)
);


-- =====================================================================
-- 12. attendance_records — siswa ⇄ sesi presensi (R16, R17)
-- =====================================================================
create table public.attendance_records (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.attendance_sessions (id) on delete cascade,
  student_id  uuid not null references public.profiles (id) on delete cascade,
  status      text not null default 'hadir' check (status in ('hadir', 'izin', 'sakit', 'alpa')),
  note        text,
  unique (session_id, student_id)
);


-- =====================================================================
-- Index untuk kolom FK yang sering dipakai di filter (.eq('class_id', ...), dst.)
-- Postgres tidak membuat index FK secara otomatis.
-- Kolom yang sudah jadi kolom pertama di unique gabungan tidak perlu index lagi.
-- =====================================================================
create index on public.classes (teacher_id);
create index on public.class_members (student_id);
create index on public.materials (class_id, sort_order);
create index on public.material_progress (student_id);
create index on public.assignments (class_id);
create index on public.assignments (material_id);
create index on public.questions (assignment_id, sort_order);
create index on public.submissions (student_id);
create index on public.schedules (class_id, day_of_week);
create index on public.announcements (class_id, created_at desc);
create index on public.announcements (author_id);
create index on public.attendance_sessions (class_id, session_date);
create index on public.attendance_records (student_id);


-- =====================================================================
-- Profil otomatis saat daftar
-- =====================================================================
-- Layar Daftar Siswa / Daftar Guru memanggil:
--   supabase.auth.signUp({
--     email, password,
--     options: { data: { role: 'siswa', full_name, nis, class_name } }   // guru: role 'guru', nip
--   })
-- Trigger ini lalu membuat baris profiles dari data tersebut. Aplikasi tidak perlu
-- insert ke profiles sendiri (yang akan gagal karena RLS sebelum email dikonfirmasi).
-- Akun yang dibuat lewat dashboard tanpa metadata 'role' dilewati; isi profiles-nya lewat seed.sql.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.raw_user_meta_data ? 'role' then
    insert into public.profiles (id, role, full_name, nis, nip, class_name)
    values (
      new.id,
      new.raw_user_meta_data ->> 'role',
      coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
      nullif(new.raw_user_meta_data ->> 'nis', ''),
      nullif(new.raw_user_meta_data ->> 'nip', ''),
      nullif(new.raw_user_meta_data ->> 'class_name', '')
    );
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- =====================================================================
-- Login dengan NIS / NIP  (PERLU DISEPAKATI PJ-1 & PJ-2)
-- =====================================================================
-- Supabase Auth hanya menerima email + password. Alur di layar Login:
--   1. Input mengandung '@'  → langsung signInWithPassword({ email: input, password }).
--   2. Selain itu (NIS/NIP)  → const { data: email } = await supabase.rpc('get_login_email', { p_identifier: input });
--                              lalu signInWithPassword({ email, password }).
-- Catatan keamanan: fungsi ini bisa dipanggil sebelum login, jadi siapa pun yang tahu
-- sebuah NIS/NIP bisa mengetahui email pemiliknya. Masih wajar untuk proyek kelas;
-- sebutkan sebagai keterbatasan di laporan.
create or replace function public.get_login_email(p_identifier text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select u.email
  from auth.users u
  join public.profiles p on p.id = u.id
  where p.nis = trim(p_identifier) or p.nip = trim(p_identifier)
  limit 1;
$$;

revoke all on function public.get_login_email(text) from public;
grant execute on function public.get_login_email(text) to anon, authenticated;
