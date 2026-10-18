-- 004_profil_kelas.sql — Pemilik: PJ-2
-- Tambahan kolom dari desain Figma:
--   * profiles.phone        — "Nomor HP" di layar Daftar Siswa / Daftar Guru
--   * classes.academic_year — "Tahun ajaran" di layar Buat Kelas, mis. '2026/2027 · Ganjil'
-- Jalankan setelah 001–003. Trigger handle_new_user diperbarui agar ikut menyimpan phone.

alter table public.profiles add column phone text;
alter table public.classes  add column academic_year text;

-- 002 membatasi kolom profiles yang boleh diubah sendiri; tambahkan phone.
grant update (phone) on public.profiles to authenticated;

-- Sama dengan 001, ditambah kolom phone.
-- signUp({ options: { data: { role, full_name, nis | nip, phone, class_name? } } })
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.raw_user_meta_data ? 'role' then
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
