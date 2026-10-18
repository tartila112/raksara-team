-- 002_rls.sql — Pemilik: PJ-2
-- Row Level Security untuk 12 tabel di 001_init_schema.sql. WAJIB dijalankan tepat setelah 001.
--
-- Prinsip:
--   * Semua policy hanya untuk role 'authenticated'. Pengguna belum login (anon) tidak bisa
--     membaca tabel apa pun; satu-satunya yang boleh dipanggil anon adalah get_login_email().
--   * Guru = pemilik kelas (classes.teacher_id). Siswa = anggota kelas (class_members).
--   * Pengecekan "guru kelas ini?" / "anggota kelas ini?" lewat fungsi security definer di bawah,
--     supaya policy antar-tabel tidak saling memanggil (infinite recursion).
--   * Aksi yang butuh melewati RLS dibuat sebagai RPC:
--       join_class(p_code)                          → siswa gabung kelas dengan kode
--       submit_latihan(p_assignment_id, p_answers)  → kumpul latihan + nilai otomatis di server
--       get_questions_with_answers(p_assignment_id) → soal + kunci (guru, atau siswa yang sudah mengumpulkan)
--
-- Catatan untuk services:
--   * questions: siswa & guru TIDAK bisa select kolom correct_option dan explanation langsung.
--     Jangan pakai select('*') pada questions — sebutkan kolomnya (lihat QUESTION_COLUMNS di services/tugas.js).
--   * submissions: siswa tidak bisa mengisi score/feedback/graded_at (dipaksa NULL oleh trigger).
--     Guru hanya bisa mengubah score & feedback; graded_at terisi otomatis.


-- =====================================================================
-- Fungsi bantu (security definer: membaca tabel tanpa terkena RLS)
-- =====================================================================
create or replace function public.is_guru()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'guru'
  );
$$;

create or replace function public.is_class_teacher(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.classes where id = p_class_id and teacher_id = (select auth.uid())
  );
$$;

create or replace function public.is_class_member(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.class_members where class_id = p_class_id and student_id = (select auth.uid())
  );
$$;

-- Guru pemilik ATAU siswa anggota.
create or replace function public.can_view_class(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_class_teacher(p_class_id) or public.is_class_member(p_class_id);
$$;

create or replace function public.material_class_id(p_material_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select class_id from public.materials where id = p_material_id;
$$;

create or replace function public.assignment_class_id(p_assignment_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select class_id from public.assignments where id = p_assignment_id;
$$;

create or replace function public.session_class_id(p_session_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select class_id from public.attendance_sessions where id = p_session_id;
$$;

-- Apakah pengguna yang login dan p_profile_id berada di kelas yang sama
-- (guru ⇄ siswanya, atau sesama siswa satu kelas)?
create or replace function public.shares_class(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    -- saya guru, dia siswa di kelas saya
    select 1 from public.classes c
    join public.class_members m on m.class_id = c.id
    where c.teacher_id = (select auth.uid()) and m.student_id = p_profile_id
  ) or exists (
    -- saya siswa, dia guru kelas saya
    select 1 from public.class_members m
    join public.classes c on c.id = m.class_id
    where m.student_id = (select auth.uid()) and c.teacher_id = p_profile_id
  ) or exists (
    -- sesama siswa satu kelas
    select 1 from public.class_members a
    join public.class_members b on b.class_id = a.class_id
    where a.student_id = (select auth.uid()) and b.student_id = p_profile_id
  );
$$;


-- generate_class_code() (001) mengecek kode yang sudah dipakai. Setelah RLS aktif, guru hanya
-- melihat kelasnya sendiri, jadi fungsi ini harus security definer agar cek keunikannya lengkap.
alter function public.generate_class_code() security definer set search_path = '';


-- =====================================================================
-- Aktifkan RLS di semua tabel
-- =====================================================================
alter table public.profiles            enable row level security;
alter table public.classes             enable row level security;
alter table public.class_members       enable row level security;
alter table public.materials           enable row level security;
alter table public.material_progress   enable row level security;
alter table public.assignments         enable row level security;
alter table public.questions           enable row level security;
alter table public.submissions         enable row level security;
alter table public.schedules           enable row level security;
alter table public.announcements       enable row level security;
alter table public.attendance_sessions enable row level security;
alter table public.attendance_records  enable row level security;


-- =====================================================================
-- 1. profiles
-- =====================================================================
-- Insert dilakukan trigger handle_new_user (001). Role, NIS, dan NIP tidak bisa diubah sendiri.
create policy "profiles: baca diri sendiri & teman sekelas"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.shares_class(id));

create policy "profiles: ubah diri sendiri"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (full_name, class_name, avatar_url) on public.profiles to authenticated;


-- =====================================================================
-- 2. classes
-- =====================================================================
-- teacher_id dicek langsung (bukan lewat is_class_teacher) supaya insert(...).select()
-- langsung mengembalikan baris kelas yang baru dibuat.
create policy "classes: guru pemilik & anggota membaca"
  on public.classes for select to authenticated
  using (teacher_id = (select auth.uid()) or public.is_class_member(id));

create policy "classes: guru membuat kelas"
  on public.classes for insert to authenticated
  with check (teacher_id = (select auth.uid()) and public.is_guru());

create policy "classes: guru pemilik mengubah"
  on public.classes for update to authenticated
  using (teacher_id = (select auth.uid()))
  with check (teacher_id = (select auth.uid()));

create policy "classes: guru pemilik menghapus"
  on public.classes for delete to authenticated
  using (teacher_id = (select auth.uid()));


-- =====================================================================
-- 3. class_members
-- =====================================================================
-- Siswa bergabung lewat RPC join_class(), bukan insert langsung (siswa belum bisa melihat
-- kelasnya sebelum menjadi anggota).
create policy "class_members: anggota & guru kelas membaca"
  on public.class_members for select to authenticated
  using (student_id = (select auth.uid()) or public.can_view_class(class_id));

create policy "class_members: siswa keluar / guru mengeluarkan"
  on public.class_members for delete to authenticated
  using (student_id = (select auth.uid()) or public.is_class_teacher(class_id));

create or replace function public.join_class(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_class_id uuid;
begin
  if not exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'siswa') then
    raise exception 'Hanya siswa yang bisa bergabung ke kelas';
  end if;

  select id into v_class_id from public.classes where class_code = upper(trim(p_code));
  if v_class_id is null then
    raise exception 'Kode kelas tidak ditemukan';
  end if;

  insert into public.class_members (class_id, student_id)
  values (v_class_id, (select auth.uid()))
  on conflict (class_id, student_id) do nothing;

  return v_class_id;
end;
$$;


-- =====================================================================
-- 4. materials
-- =====================================================================
create policy "materials: anggota & guru kelas membaca"
  on public.materials for select to authenticated
  using (public.can_view_class(class_id));

create policy "materials: guru kelas menambah"
  on public.materials for insert to authenticated
  with check (public.is_class_teacher(class_id));

create policy "materials: guru kelas mengubah"
  on public.materials for update to authenticated
  using (public.is_class_teacher(class_id))
  with check (public.is_class_teacher(class_id));

create policy "materials: guru kelas menghapus"
  on public.materials for delete to authenticated
  using (public.is_class_teacher(class_id));


-- =====================================================================
-- 5. material_progress
-- =====================================================================
create policy "material_progress: siswa sendiri & guru kelas membaca"
  on public.material_progress for select to authenticated
  using (
    student_id = (select auth.uid())
    or public.is_class_teacher(public.material_class_id(material_id))
  );

create policy "material_progress: siswa menandai materinya"
  on public.material_progress for insert to authenticated
  with check (
    student_id = (select auth.uid())
    and public.is_class_member(public.material_class_id(material_id))
  );

create policy "material_progress: siswa mengubah progresnya"
  on public.material_progress for update to authenticated
  using (student_id = (select auth.uid()))
  with check (
    student_id = (select auth.uid())
    and public.is_class_member(public.material_class_id(material_id))
  );

create policy "material_progress: siswa menghapus progresnya"
  on public.material_progress for delete to authenticated
  using (student_id = (select auth.uid()));


-- =====================================================================
-- 6. assignments
-- =====================================================================
create policy "assignments: anggota & guru kelas membaca"
  on public.assignments for select to authenticated
  using (public.can_view_class(class_id));

create policy "assignments: guru kelas menambah"
  on public.assignments for insert to authenticated
  with check (public.is_class_teacher(class_id));

create policy "assignments: guru kelas mengubah"
  on public.assignments for update to authenticated
  using (public.is_class_teacher(class_id))
  with check (public.is_class_teacher(class_id));

create policy "assignments: guru kelas menghapus"
  on public.assignments for delete to authenticated
  using (public.is_class_teacher(class_id));


-- =====================================================================
-- 7. questions
-- =====================================================================
-- RLS mengatur baris; GRANT per kolom menyembunyikan correct_option & explanation.
-- Kunci jawaban dibaca lewat get_questions_with_answers().
create policy "questions: anggota & guru kelas membaca"
  on public.questions for select to authenticated
  using (public.can_view_class(public.assignment_class_id(assignment_id)));

create policy "questions: guru kelas menambah"
  on public.questions for insert to authenticated
  with check (public.is_class_teacher(public.assignment_class_id(assignment_id)));

create policy "questions: guru kelas mengubah"
  on public.questions for update to authenticated
  using (public.is_class_teacher(public.assignment_class_id(assignment_id)))
  with check (public.is_class_teacher(public.assignment_class_id(assignment_id)));

create policy "questions: guru kelas menghapus"
  on public.questions for delete to authenticated
  using (public.is_class_teacher(public.assignment_class_id(assignment_id)));

revoke select on public.questions from anon, authenticated;
grant select (id, assignment_id, question_text, options, points, sort_order)
  on public.questions to authenticated;

create or replace function public.get_questions_with_answers(p_assignment_id uuid)
returns setof public.questions
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (
    public.is_class_teacher(public.assignment_class_id(p_assignment_id))
    or exists (
      select 1 from public.submissions
      where assignment_id = p_assignment_id and student_id = (select auth.uid())
    )
  ) then
    raise exception 'Kunci jawaban hanya bisa dilihat guru atau siswa yang sudah mengumpulkan';
  end if;

  return query
    select * from public.questions
    where assignment_id = p_assignment_id
    order by sort_order, id;
end;
$$;


-- =====================================================================
-- 8. submissions
-- =====================================================================
create policy "submissions: siswa sendiri & guru kelas membaca"
  on public.submissions for select to authenticated
  using (
    student_id = (select auth.uid())
    or public.is_class_teacher(public.assignment_class_id(assignment_id))
  );

create policy "submissions: siswa anggota mengumpulkan"
  on public.submissions for insert to authenticated
  with check (
    student_id = (select auth.uid())
    and public.is_class_member(public.assignment_class_id(assignment_id))
  );

create policy "submissions: siswa mengumpulkan ulang / guru menilai"
  on public.submissions for update to authenticated
  using (
    student_id = (select auth.uid())
    or public.is_class_teacher(public.assignment_class_id(assignment_id))
  );

create policy "submissions: siswa membatalkan sebelum dinilai"
  on public.submissions for delete to authenticated
  using (student_id = (select auth.uid()) and score is null);

-- Menjaga kolom mana yang boleh diubah siapa. Hanya berlaku untuk request dari aplikasi
-- (current_user 'authenticated'); dashboard, seed.sql, dan RPC security definer
-- (current_user 'postgres') tidak dibatasi. Karena itu fungsi ini SENGAJA bukan security definer.
create or replace function public.guard_submission()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_max_score numeric;
begin
  select max_score into v_max_score from public.assignments where id = new.assignment_id;
  if new.score is not null and new.score > v_max_score then
    raise exception 'Nilai (%) melebihi nilai maksimal tugas (%)', new.score, v_max_score;
  end if;

  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    new.assignment_id := old.assignment_id;
    new.student_id    := old.student_id;
  end if;

  if new.student_id = (select auth.uid()) then
    -- Siswa mengumpulkan / mengumpulkan ulang: status kembali "menunggu dinilai".
    new.score        := null;
    new.feedback     := null;
    new.graded_at    := null;
    new.submitted_at := now();
  else
    -- Guru menilai: jawaban siswa tidak boleh diubah.
    new.file_url     := old.file_url;
    new.answers      := old.answers;
    new.submitted_at := old.submitted_at;
    new.graded_at    := case when new.score is null then null else now() end;
  end if;

  return new;
end;
$$;

create trigger guard_submission
  before insert or update on public.submissions
  for each row execute function public.guard_submission();

-- Kumpul latihan pilihan ganda. Nilai dihitung di server dari kunci jawaban, lalu
-- disimpan dengan upsert (ulangi latihan = timpa baris yang sama).
-- p_answers: {"<question_id>": "B", ...}
-- Nilai = (jumlah poin soal benar / total poin) × assignments.max_score, dibulatkan 2 desimal.
create or replace function public.submit_latihan(p_assignment_id uuid, p_answers jsonb)
returns public.submissions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_assignment public.assignments;
  v_total      numeric;
  v_benar      numeric;
  v_result     public.submissions;
begin
  select * into v_assignment from public.assignments where id = p_assignment_id;
  if v_assignment.id is null or v_assignment.type <> 'latihan' then
    raise exception 'Latihan tidak ditemukan';
  end if;
  if not public.is_class_member(v_assignment.class_id) then
    raise exception 'Kamu bukan anggota kelas ini';
  end if;
  if jsonb_typeof(p_answers) <> 'object' then
    raise exception 'Format jawaban harus objek {"<question_id>": "<key>"}';
  end if;

  select
    coalesce(sum(q.points), 0),
    coalesce(sum(q.points) filter (where p_answers ->> q.id::text = q.correct_option), 0)
  into v_total, v_benar
  from public.questions q
  where q.assignment_id = p_assignment_id;

  if v_total = 0 then
    raise exception 'Latihan ini belum memiliki soal';
  end if;

  insert into public.submissions (assignment_id, student_id, answers, score, submitted_at, graded_at)
  values (
    p_assignment_id,
    (select auth.uid()),
    p_answers,
    round(v_benar / v_total * v_assignment.max_score, 2),
    now(),
    now()
  )
  on conflict (assignment_id, student_id) do update
    set answers      = excluded.answers,
        score        = excluded.score,
        feedback     = null,
        file_url     = null,
        submitted_at = excluded.submitted_at,
        graded_at    = excluded.graded_at
  returning * into v_result;

  return v_result;
end;
$$;


-- =====================================================================
-- 9. schedules
-- =====================================================================
create policy "schedules: anggota & guru kelas membaca"
  on public.schedules for select to authenticated
  using (public.can_view_class(class_id));

create policy "schedules: guru kelas menambah"
  on public.schedules for insert to authenticated
  with check (public.is_class_teacher(class_id));

create policy "schedules: guru kelas mengubah"
  on public.schedules for update to authenticated
  using (public.is_class_teacher(class_id))
  with check (public.is_class_teacher(class_id));

create policy "schedules: guru kelas menghapus"
  on public.schedules for delete to authenticated
  using (public.is_class_teacher(class_id));


-- =====================================================================
-- 10. announcements
-- =====================================================================
create policy "announcements: anggota & guru kelas membaca"
  on public.announcements for select to authenticated
  using (public.can_view_class(class_id));

create policy "announcements: guru kelas menulis atas namanya"
  on public.announcements for insert to authenticated
  with check (author_id = (select auth.uid()) and public.is_class_teacher(class_id));

create policy "announcements: guru kelas mengubah"
  on public.announcements for update to authenticated
  using (public.is_class_teacher(class_id))
  with check (public.is_class_teacher(class_id));

create policy "announcements: guru kelas menghapus"
  on public.announcements for delete to authenticated
  using (public.is_class_teacher(class_id));


-- =====================================================================
-- 11. attendance_sessions
-- =====================================================================
create policy "attendance_sessions: anggota & guru kelas membaca"
  on public.attendance_sessions for select to authenticated
  using (public.can_view_class(class_id));

create policy "attendance_sessions: guru kelas menambah"
  on public.attendance_sessions for insert to authenticated
  with check (public.is_class_teacher(class_id));

create policy "attendance_sessions: guru kelas mengubah"
  on public.attendance_sessions for update to authenticated
  using (public.is_class_teacher(class_id))
  with check (public.is_class_teacher(class_id));

create policy "attendance_sessions: guru kelas menghapus"
  on public.attendance_sessions for delete to authenticated
  using (public.is_class_teacher(class_id));


-- =====================================================================
-- 12. attendance_records
-- =====================================================================
create policy "attendance_records: siswa sendiri & guru kelas membaca"
  on public.attendance_records for select to authenticated
  using (
    student_id = (select auth.uid())
    or public.is_class_teacher(public.session_class_id(session_id))
  );

create policy "attendance_records: guru kelas menambah"
  on public.attendance_records for insert to authenticated
  with check (public.is_class_teacher(public.session_class_id(session_id)));

create policy "attendance_records: guru kelas mengubah"
  on public.attendance_records for update to authenticated
  using (public.is_class_teacher(public.session_class_id(session_id)))
  with check (public.is_class_teacher(public.session_class_id(session_id)));

create policy "attendance_records: guru kelas menghapus"
  on public.attendance_records for delete to authenticated
  using (public.is_class_teacher(public.session_class_id(session_id)));


-- =====================================================================
-- Hak eksekusi fungsi
-- =====================================================================
-- Postgres memberi EXECUTE ke PUBLIC secara default. Cabut, lalu beri hanya yang perlu.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.guard_submission() from public, anon, authenticated;

revoke execute on function public.join_class(text) from public, anon;
revoke execute on function public.submit_latihan(uuid, jsonb) from public, anon;
revoke execute on function public.get_questions_with_answers(uuid) from public, anon;
grant execute on function public.join_class(text) to authenticated;
grant execute on function public.submit_latihan(uuid, jsonb) to authenticated;
grant execute on function public.get_questions_with_answers(uuid) to authenticated;
