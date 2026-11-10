-- 005_pustaka.sql — Pemilik: PJ-2
-- Pustaka Materi: materi UMUM (mis. Sistem Operasi) yang bisa dipelajari semua pengguna yang login,
-- tanpa harus bergabung ke kelas. Materi diunggah oleh peran baru 'admin' (Pengelola Materi).
-- Jalankan setelah 001–004.
--
-- Isi:
--   * profiles.role ditambah 'admin' (tanpa NIS/NIP). Akun admin TIDAK bisa dibuat lewat layar Daftar.
--   * 5 tabel: library_topics, library_items, library_progress, library_questions, library_attempts
--   * Bucket Storage 'library' (private, 50 MB per file), path: <topic_id>/<nama-file>
--   * RPC: submit_library_quiz, get_library_questions_with_answers, get_library_stats
--
-- Nilai pilihan:
--   profiles.role       'siswa' | 'guru' | 'admin'
--   library_items.type  'video' | 'audio' | 'modul'
--
-- Membuat akun admin (sekali per anggota tim pengelola):
--   1. Authentication → Users → Add user → Create new user (email + password), centang "Auto Confirm User".
--   2. Jalankan di SQL Editor (ganti email & nama):
--        insert into public.profiles (id, role, full_name)
--        select id, 'admin', 'Tim Raksara' from auth.users where email = 'admin@raksara.id'
--        on conflict (id) do update set role = 'admin', full_name = excluded.full_name;
--   3. Masuk di aplikasi lewat Pilih Peran → "Pengelola Materi" dengan email tersebut.


-- =====================================================================
-- Peran admin
-- =====================================================================
alter table public.profiles drop constraint profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('siswa', 'guru', 'admin'));

alter table public.profiles drop constraint profiles_identity_check;
alter table public.profiles add constraint profiles_identity_check check (
  (role = 'siswa' and nis is not null) or
  (role = 'guru'  and nip is not null) or
  role = 'admin'
);

-- Sama dengan 004, tetapi hanya menerima role 'siswa' / 'guru' dari metadata signUp.
-- Tanpa ini, siapa pun bisa memanggil signUp({ data: { role: 'admin' } }) dan menjadi admin.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.raw_user_meta_data ->> 'role' in ('siswa', 'guru') then
    insert into public.profiles (id, role, full_name, nis, nip, class_name, phone)
    values (
      new.id,
      new.raw_user_meta_data ->> 'role',
      coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
      nullif(new.raw_user_meta_data ->> 'nis', ''),
      nullif(new.raw_user_meta_data ->> 'nip', ''),
      nullif(new.raw_user_meta_data ->> 'class_name', ''),
      nullif(new.raw_user_meta_data ->> 'phone', '')
    );
  end if;
  return new;
end;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'
  );
$$;


-- =====================================================================
-- 1. library_topics — topik / bab pustaka (mis. "Manajemen Proses")
-- =====================================================================
-- is_published = false → draf, hanya terlihat admin. Dipakai supaya tim bisa menyiapkan
-- isi topik dulu sebelum ditampilkan ke pengguna.
create table public.library_topics (
  id            uuid primary key default gen_random_uuid(),
  subject       text not null default 'Sistem Operasi',
  title         text not null,
  description   text,
  sort_order    integer not null default 0,
  is_published  boolean not null default false,
  created_at    timestamptz not null default now()
);


-- =====================================================================
-- 2. library_items — materi di dalam topik: video, audio, atau modul
-- =====================================================================
create table public.library_items (
  id           uuid primary key default gen_random_uuid(),
  topic_id     uuid not null references public.library_topics (id) on delete cascade,
  title        text not null,
  description  text,                -- ringkasan / catatan materi
  type         text not null check (type in ('video', 'audio', 'modul')),
  file_url     text not null,       -- path di bucket 'library', atau URL penuh (mis. YouTube) untuk video
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);


-- =====================================================================
-- 3. library_progress — pengguna ⇄ materi yang sudah diselesaikan
-- =====================================================================
-- Ada baris = selesai. Batal selesai = hapus baris.
create table public.library_progress (
  id            uuid primary key default gen_random_uuid(),
  item_id       uuid not null references public.library_items (id) on delete cascade,
  user_id       uuid not null references public.profiles (id) on delete cascade,
  completed_at  timestamptz not null default now(),
  unique (item_id, user_id)
);


-- =====================================================================
-- 4. library_questions — latihan soal pilihan ganda per topik
-- =====================================================================
-- options sama dengan questions (001): [{"key":"A","text":"..."}, ...]
create table public.library_questions (
  id              uuid primary key default gen_random_uuid(),
  topic_id        uuid not null references public.library_topics (id) on delete cascade,
  question_text   text not null,
  options         jsonb not null check (jsonb_typeof(options) = 'array'),
  correct_option  text not null,
  explanation     text,
  sort_order      integer not null default 0
);


-- =====================================================================
-- 5. library_attempts — hasil latihan terakhir + skor terbaik per pengguna per topik
-- =====================================================================
-- Diisi HANYA lewat submit_library_quiz() (nilai dihitung di server). score: 0–100.
create table public.library_attempts (
  id             uuid primary key default gen_random_uuid(),
  topic_id       uuid not null references public.library_topics (id) on delete cascade,
  user_id        uuid not null references public.profiles (id) on delete cascade,
  answers        jsonb not null,    -- {"<question_id>": "B", ...}
  correct_count  integer not null,
  total_count    integer not null,
  score          numeric(5, 2) not null,
  best_score     numeric(5, 2) not null,
  attempt_count  integer not null default 1,
  submitted_at   timestamptz not null default now(),
  unique (topic_id, user_id)
);


create index on public.library_topics (sort_order);
create index on public.library_items (topic_id, sort_order);
create index on public.library_progress (user_id);
create index on public.library_questions (topic_id, sort_order);
create index on public.library_attempts (user_id);


-- =====================================================================
-- Fungsi bantu
-- =====================================================================
-- Topik terlihat oleh pengguna yang login: sudah terbit, atau pengguna adalah admin.
create or replace function public.library_topic_visible(p_topic_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.library_topics
    where id = p_topic_id and (is_published or public.is_admin())
  );
$$;

create or replace function public.library_item_topic_id(p_item_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select topic_id from public.library_items where id = p_item_id;
$$;


-- =====================================================================
-- RLS
-- =====================================================================
alter table public.library_topics    enable row level security;
alter table public.library_items     enable row level security;
alter table public.library_progress  enable row level security;
alter table public.library_questions enable row level security;
alter table public.library_attempts  enable row level security;

-- library_topics
create policy "library_topics: semua membaca yang terbit, admin semua"
  on public.library_topics for select to authenticated
  using (is_published or public.is_admin());

create policy "library_topics: admin menambah"
  on public.library_topics for insert to authenticated
  with check (public.is_admin());

create policy "library_topics: admin mengubah"
  on public.library_topics for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "library_topics: admin menghapus"
  on public.library_topics for delete to authenticated
  using (public.is_admin());

-- library_items
create policy "library_items: membaca materi topik yang terlihat"
  on public.library_items for select to authenticated
  using (public.library_topic_visible(topic_id));

create policy "library_items: admin menambah"
  on public.library_items for insert to authenticated
  with check (public.is_admin());

create policy "library_items: admin mengubah"
  on public.library_items for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "library_items: admin menghapus"
  on public.library_items for delete to authenticated
  using (public.is_admin());

-- library_progress
create policy "library_progress: diri sendiri & admin membaca"
  on public.library_progress for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

create policy "library_progress: menandai materi sendiri"
  on public.library_progress for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.library_topic_visible(public.library_item_topic_id(item_id))
  );

create policy "library_progress: membatalkan tanda sendiri"
  on public.library_progress for delete to authenticated
  using (user_id = (select auth.uid()));

-- library_questions — kunci & pembahasan disembunyikan lewat GRANT per kolom (seperti questions di 002).
create policy "library_questions: membaca soal topik yang terlihat"
  on public.library_questions for select to authenticated
  using (public.library_topic_visible(topic_id));

create policy "library_questions: admin menambah"
  on public.library_questions for insert to authenticated
  with check (public.is_admin());

create policy "library_questions: admin mengubah"
  on public.library_questions for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "library_questions: admin menghapus"
  on public.library_questions for delete to authenticated
  using (public.is_admin());

revoke select on public.library_questions from anon, authenticated;
grant select (id, topic_id, question_text, options, sort_order) on public.library_questions to authenticated;

-- library_attempts — hanya dibaca langsung; ditulis lewat submit_library_quiz().
create policy "library_attempts: diri sendiri & admin membaca"
  on public.library_attempts for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

revoke insert, update, delete on public.library_attempts from anon, authenticated;


-- =====================================================================
-- RPC
-- =====================================================================
-- Soal + kunci + pembahasan: untuk admin, atau pengguna yang sudah pernah mengerjakan topik ini.
create or replace function public.get_library_questions_with_answers(p_topic_id uuid)
returns setof public.library_questions
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (
    public.is_admin()
    or exists (
      select 1 from public.library_attempts
      where topic_id = p_topic_id and user_id = (select auth.uid())
    )
  ) then
    raise exception 'Pembahasan bisa dilihat setelah kamu mengerjakan latihan ini';
  end if;

  return query
    select * from public.library_questions
    where topic_id = p_topic_id
    order by sort_order, id;
end;
$$;

-- Kumpul latihan topik. Nilai = benar / jumlah soal × 100. Mengulang = timpa hasil terakhir,
-- skor terbaik dan jumlah percobaan tetap tersimpan.
-- p_answers: {"<question_id>": "B", ...}
create or replace function public.submit_library_quiz(p_topic_id uuid, p_answers jsonb)
returns public.library_attempts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total   integer;
  v_benar   integer;
  v_score   numeric;
  v_result  public.library_attempts;
begin
  if (select auth.uid()) is null then
    raise exception 'Kamu belum login';
  end if;
  if not public.library_topic_visible(p_topic_id) then
    raise exception 'Topik tidak ditemukan';
  end if;
  if jsonb_typeof(p_answers) <> 'object' then
    raise exception 'Format jawaban harus objek {"<question_id>": "<key>"}';
  end if;

  select
    count(*),
    count(*) filter (where p_answers ->> q.id::text = q.correct_option)
  into v_total, v_benar
  from public.library_questions q
  where q.topic_id = p_topic_id;

  if v_total = 0 then
    raise exception 'Latihan ini belum memiliki soal';
  end if;

  v_score := round(v_benar::numeric / v_total * 100, 2);

  insert into public.library_attempts (topic_id, user_id, answers, correct_count, total_count, score, best_score)
  values (p_topic_id, (select auth.uid()), p_answers, v_benar, v_total, v_score, v_score)
  on conflict (topic_id, user_id) do update
    set answers       = excluded.answers,
        correct_count = excluded.correct_count,
        total_count   = excluded.total_count,
        score         = excluded.score,
        best_score    = greatest(public.library_attempts.best_score, excluded.score),
        attempt_count = public.library_attempts.attempt_count + 1,
        submitted_at  = now()
  returning * into v_result;

  return v_result;
end;
$$;

-- Ringkasan untuk Beranda admin.
create or replace function public.get_library_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Hanya pengelola materi yang bisa melihat ringkasan ini';
  end if;

  return jsonb_build_object(
    'topics',      (select count(*) from public.library_topics),
    'published',   (select count(*) from public.library_topics where is_published),
    'videos',      (select count(*) from public.library_items where type = 'video'),
    'audios',      (select count(*) from public.library_items where type = 'audio'),
    'modules',     (select count(*) from public.library_items where type = 'modul'),
    'questions',   (select count(*) from public.library_questions),
    'learners',    (select count(*) from (
                      select user_id from public.library_progress
                      union
                      select user_id from public.library_attempts
                    ) as learners),
    'attempts',    (select coalesce(sum(attempt_count), 0) from public.library_attempts),
    'avg_score',   (select round(avg(score), 1) from public.library_attempts)
  );
end;
$$;

revoke execute on function public.get_library_questions_with_answers(uuid) from public, anon;
revoke execute on function public.submit_library_quiz(uuid, jsonb) from public, anon;
revoke execute on function public.get_library_stats() from public, anon;
grant execute on function public.get_library_questions_with_answers(uuid) to authenticated;
grant execute on function public.submit_library_quiz(uuid, jsonb) to authenticated;
grant execute on function public.get_library_stats() to authenticated;


-- =====================================================================
-- Storage: bucket library  (path <topic_id>/<nama-file>)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit)
values ('library', 'library', false, 52428800)
on conflict (id) do nothing;

create policy "library: membaca berkas topik yang terlihat"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'library'
    and public.library_topic_visible(public.uuid_or_null((storage.foldername(name))[1]))
  );

create policy "library: admin mengunggah"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'library' and public.is_admin());

create policy "library: admin mengganti"
  on storage.objects for update to authenticated
  using (bucket_id = 'library' and public.is_admin());

create policy "library: admin menghapus"
  on storage.objects for delete to authenticated
  using (bucket_id = 'library' and public.is_admin());
