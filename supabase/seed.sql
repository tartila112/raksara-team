-- seed.sql — Pemilik: PJ-2
-- Data contoh untuk pengujian: 1 guru, 3 siswa, 1 kelas, beberapa materi, tugas, dan soal latihan.
--
-- Langkah:
--   1. Jalankan 001, 002, 003 lebih dulu.
--   2. Authentication → Users → Add user → Create new user, centang "Auto Confirm User".
--      Buat 4 akun berikut (password bebas, mis. Raksara123!):
--        guru@raksara.test, siswa1@raksara.test, siswa2@raksara.test, siswa3@raksara.test
--   3. Jalankan file ini di SQL Editor. Aman dijalankan berulang (on conflict do nothing).
--
-- Login di aplikasi bisa memakai email di atas, atau NIS/NIP di bawah.
-- Id tetap (00000000-...) dipakai supaya mudah dirujuk saat menguji.

begin;

do $$
begin
  if (select count(*) from auth.users where email in (
    'guru@raksara.test', 'siswa1@raksara.test', 'siswa2@raksara.test', 'siswa3@raksara.test'
  )) < 4 then
    raise exception 'Buat dulu 4 akun di Authentication → Users (lihat komentar di atas seed.sql)';
  end if;
end;
$$;


-- profiles — akun dari dashboard tidak punya metadata 'role', jadi trigger melewatinya.
insert into public.profiles (id, role, full_name, nis, nip, class_name)
select u.id, v.role, v.full_name, v.nis, v.nip, v.class_name
from (values
  ('guru@raksara.test',   'guru',  'Budi Santoso, S.Kom.', null,         '198705122010011003', null),
  ('siswa1@raksara.test', 'siswa', 'Ani Lestari',          '0012345601', null,                 'XI RPL 1'),
  ('siswa2@raksara.test', 'siswa', 'Rizky Pratama',        '0012345602', null,                 'XI RPL 1'),
  ('siswa3@raksara.test', 'siswa', 'Siti Nurhaliza',       '0012345603', null,                 'XI RPL 1')
) as v (email, role, full_name, nis, nip, class_name)
join auth.users u on u.email = v.email
on conflict (id) do nothing;


-- classes
insert into public.classes (id, teacher_id, name, subject, description, class_code)
select '00000000-0000-4000-a000-0000000c1a55', u.id,
       'XI RPL 1 — Jaringan Dasar', 'Komputer dan Jaringan Dasar',
       'Kelas contoh untuk pengujian RAKSARA.', 'RKSJAR'
from auth.users u where u.email = 'guru@raksara.test'
on conflict (id) do nothing;


-- class_members — ketiga siswa
insert into public.class_members (class_id, student_id)
select '00000000-0000-4000-a000-0000000c1a55', u.id
from auth.users u
where u.email in ('siswa1@raksara.test', 'siswa2@raksara.test', 'siswa3@raksara.test')
on conflict (class_id, student_id) do nothing;


-- materials — file_url untuk 'gambar' & 'modul' berupa path di bucket 'materials'.
-- File-nya belum ada; unggah sendiri ke path yang sama jika ingin menguji pratinjau berkas.
insert into public.materials (id, class_id, title, description, type, file_url, sort_order)
values
  ('00000000-0000-4000-a000-000000000a01', '00000000-0000-4000-a000-0000000c1a55',
   'Pengenalan Topologi Jaringan', 'Bus, star, ring, mesh, dan contohnya.',
   'gambar', '00000000-0000-4000-a000-0000000c1a55/topologi.png', 1),
  ('00000000-0000-4000-a000-000000000a02', '00000000-0000-4000-a000-0000000c1a55',
   'Perangkat Jaringan', 'Video penjelasan router, switch, hub, dan modem.',
   'video', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 2),
  ('00000000-0000-4000-a000-000000000a03', '00000000-0000-4000-a000-0000000c1a55',
   'Modul Pengalamatan IP', 'Modul PDF IPv4, subnet mask, dan kelas IP.',
   'modul', '00000000-0000-4000-a000-0000000c1a55/modul-ip.pdf', 3)
on conflict (id) do nothing;


-- material_progress — siswa1 sudah menyelesaikan 2 materi, siswa2 satu materi
insert into public.material_progress (material_id, student_id, is_completed, completed_at)
select v.material_id::uuid, u.id, true, now() - v.ago::interval
from (values
  ('00000000-0000-4000-a000-000000000a01', 'siswa1@raksara.test', '3 days'),
  ('00000000-0000-4000-a000-000000000a02', 'siswa1@raksara.test', '2 days'),
  ('00000000-0000-4000-a000-000000000a01', 'siswa2@raksara.test', '1 day')
) as v (material_id, email, ago)
join auth.users u on u.email = v.email
on conflict (material_id, student_id) do nothing;


-- assignments — 1 tugas unggah berkas, 1 latihan pilihan ganda
insert into public.assignments (id, class_id, material_id, title, description, type, deadline, max_score)
values
  ('00000000-0000-4000-a000-000000000b01', '00000000-0000-4000-a000-0000000c1a55',
   '00000000-0000-4000-a000-000000000a01',
   'Gambar Topologi Jaringan Sekolah',
   'Gambarkan topologi jaringan lab komputer sekolahmu, lalu unggah dalam bentuk PDF atau foto.',
   'tugas', now() + interval '7 days', 100),
  ('00000000-0000-4000-a000-000000000b02', '00000000-0000-4000-a000-0000000c1a55',
   '00000000-0000-4000-a000-000000000a02',
   'Latihan Perangkat Jaringan',
   'Kerjakan 3 soal pilihan ganda berikut.',
   'latihan', null, 100)
on conflict (id) do nothing;


-- questions — untuk latihan b02
insert into public.questions (id, assignment_id, question_text, options, correct_option, explanation, points, sort_order)
values
  ('00000000-0000-4000-a000-000000000d01', '00000000-0000-4000-a000-000000000b02',
   'Perangkat yang menghubungkan dua jaringan berbeda dan menentukan jalur paket adalah…',
   '[{"key":"A","text":"Hub"},{"key":"B","text":"Router"},{"key":"C","text":"Switch"},{"key":"D","text":"Repeater"}]',
   'B', 'Router bekerja di layer 3 dan meneruskan paket antar-jaringan berdasarkan alamat IP.', 1, 1),
  ('00000000-0000-4000-a000-000000000d02', '00000000-0000-4000-a000-000000000b02',
   'Perangkat yang meneruskan frame hanya ke port tujuan berdasarkan alamat MAC adalah…',
   '[{"key":"A","text":"Switch"},{"key":"B","text":"Hub"},{"key":"C","text":"Modem"},{"key":"D","text":"Access Point"}]',
   'A', 'Switch menyimpan tabel MAC sehingga frame tidak dikirim ke semua port seperti hub.', 1, 2),
  ('00000000-0000-4000-a000-000000000d03', '00000000-0000-4000-a000-000000000b02',
   'Modem berfungsi untuk…',
   '[{"key":"A","text":"Membagi IP otomatis"},{"key":"B","text":"Memperkuat sinyal Wi-Fi"},{"key":"C","text":"Mengubah sinyal digital ⇄ analog"},{"key":"D","text":"Menyimpan data jaringan"}]',
   'C', 'Modem = modulator-demodulator, mengubah sinyal digital komputer menjadi analog dan sebaliknya.', 1, 3)
on conflict (id) do nothing;


-- submissions
--   siswa1: tugas b01 sudah dinilai, latihan b02 2/3 benar (66.67)
--   siswa2: tugas b01 menunggu dinilai
--   siswa3: belum mengumpulkan apa pun
insert into public.submissions (assignment_id, student_id, file_url, answers, score, feedback, submitted_at, graded_at)
select v.assignment_id::uuid, u.id, v.file_url, v.answers::jsonb, v.score, v.feedback,
       now() - v.submitted_ago::interval,
       case when v.score is null then null else now() - interval '1 hour' end
from (values
  ('00000000-0000-4000-a000-000000000b01', 'siswa1@raksara.test',
   '00000000-0000-4000-a000-000000000b01/SISWA_ID/topologi-ani.pdf', null,
   88.00, 'Topologi sudah benar, tambahkan keterangan IP tiap perangkat.', '2 days'),
  ('00000000-0000-4000-a000-000000000b02', 'siswa1@raksara.test', null,
   '{"00000000-0000-4000-a000-000000000d01":"B","00000000-0000-4000-a000-000000000d02":"A","00000000-0000-4000-a000-000000000d03":"B"}',
   66.67, null, '1 day'),
  ('00000000-0000-4000-a000-000000000b01', 'siswa2@raksara.test',
   '00000000-0000-4000-a000-000000000b01/SISWA_ID/topologi-rizky.jpg', null,
   null, null, '5 hours')
) as v (assignment_id, email, file_url, answers, score, feedback, submitted_ago)
join auth.users u on u.email = v.email
on conflict (assignment_id, student_id) do nothing;

-- Ganti placeholder SISWA_ID di path file dengan id siswa yang sebenarnya.
update public.submissions
set file_url = replace(file_url, 'SISWA_ID', student_id::text)
where file_url like '%SISWA_ID%';


-- schedules — Senin & Kamis
insert into public.schedules (class_id, day_of_week, start_time, end_time, room)
select '00000000-0000-4000-a000-0000000c1a55', v.day, v.start_time::time, v.end_time::time, v.room
from (values
  (1, '07:30', '09:00', 'Lab Komputer 1'),
  (4, '10:15', '11:45', 'Lab Komputer 1')
) as v (day, start_time, end_time, room)
where not exists (
  select 1 from public.schedules s
  where s.class_id = '00000000-0000-4000-a000-0000000c1a55' and s.day_of_week = v.day
);


-- announcements
insert into public.announcements (id, class_id, author_id, title, content)
select '00000000-0000-4000-a000-000000000e01', '00000000-0000-4000-a000-0000000c1a55', u.id,
       'Selamat datang di kelas Jaringan Dasar',
       'Silakan pelajari materi Topologi Jaringan terlebih dahulu, lalu kerjakan tugas sebelum tenggat.'
from auth.users u where u.email = 'guru@raksara.test'
on conflict (id) do nothing;


-- attendance_sessions + attendance_records — 2 pertemuan
insert into public.attendance_sessions (id, class_id, session_date, meeting_number, topic)
values
  ('00000000-0000-4000-a000-000000000f01', '00000000-0000-4000-a000-0000000c1a55',
   current_date - 7, 1, 'Pengenalan Topologi Jaringan'),
  ('00000000-0000-4000-a000-000000000f02', '00000000-0000-4000-a000-0000000c1a55',
   current_date, 2, 'Perangkat Jaringan')
on conflict (id) do nothing;

insert into public.attendance_records (session_id, student_id, status, note)
select v.session_id::uuid, u.id, v.status, v.note
from (values
  ('00000000-0000-4000-a000-000000000f01', 'siswa1@raksara.test', 'hadir', null),
  ('00000000-0000-4000-a000-000000000f01', 'siswa2@raksara.test', 'hadir', null),
  ('00000000-0000-4000-a000-000000000f01', 'siswa3@raksara.test', 'sakit', 'Surat dokter menyusul'),
  ('00000000-0000-4000-a000-000000000f02', 'siswa1@raksara.test', 'hadir', null),
  ('00000000-0000-4000-a000-000000000f02', 'siswa2@raksara.test', 'izin',  'Lomba LKS'),
  ('00000000-0000-4000-a000-000000000f02', 'siswa3@raksara.test', 'alpa',  null)
) as v (session_id, email, status, note)
join auth.users u on u.email = v.email
on conflict (session_id, student_id) do nothing;

commit;
