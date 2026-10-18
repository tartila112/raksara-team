-- 003_storage.sql — Pemilik: PJ-2
-- Bucket Storage dan kebijakannya. Jalankan setelah 002_rls.sql (memakai fungsi bantunya).
--
-- Kedua bucket PRIVATE: file dibuka lewat signed URL (createSignedUrl), bukan URL publik.
-- Batas 50 MB per file (batas maksimal paket Free Supabase).
--
-- Konvensi path (WAJIB diikuti services, karena policy membaca folder pertama/kedua):
--   materials   : <class_id>/<nama-file>               → materi & lampiran tugas dari guru
--   submissions : <assignment_id>/<student_id>/<nama-file> → jawaban tugas siswa
-- Kolom file_url / attachment_url di tabel menyimpan path tersebut (tanpa nama bucket).


insert into storage.buckets (id, name, public, file_size_limit)
values
  ('materials',   'materials',   false, 52428800),
  ('submissions', 'submissions', false, 52428800)
on conflict (id) do nothing;


-- Ubah teks folder menjadi uuid; NULL jika bukan uuid (supaya policy tidak error).
create or replace function public.uuid_or_null(p_text text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return p_text::uuid;
exception when invalid_text_representation then
  return null;
end;
$$;


-- =====================================================================
-- Bucket materials
-- =====================================================================
create policy "materials: anggota & guru kelas membaca"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'materials'
    and public.can_view_class(public.uuid_or_null((storage.foldername(name))[1]))
  );

create policy "materials: guru kelas mengunggah"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'materials'
    and public.is_class_teacher(public.uuid_or_null((storage.foldername(name))[1]))
  );

create policy "materials: guru kelas mengganti"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'materials'
    and public.is_class_teacher(public.uuid_or_null((storage.foldername(name))[1]))
  );

create policy "materials: guru kelas menghapus"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'materials'
    and public.is_class_teacher(public.uuid_or_null((storage.foldername(name))[1]))
  );


-- =====================================================================
-- Bucket submissions
-- =====================================================================
create policy "submissions: siswa pemilik & guru kelas membaca"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'submissions'
    and (
      (storage.foldername(name))[2] = (select auth.uid())::text
      or public.is_class_teacher(
        public.assignment_class_id(public.uuid_or_null((storage.foldername(name))[1]))
      )
    )
  );

create policy "submissions: siswa anggota mengunggah jawabannya"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'submissions'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and public.is_class_member(
      public.assignment_class_id(public.uuid_or_null((storage.foldername(name))[1]))
    )
  );

create policy "submissions: siswa mengganti jawabannya"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'submissions'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );

create policy "submissions: siswa menghapus jawabannya"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'submissions'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );
