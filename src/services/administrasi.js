// Query Supabase untuk modul administrasi. Pemilik: PJ-1 (Annisa).
// Tabel: attendance_sessions, attendance_records, schedules, announcements.
// Layar hanya memanggil fungsi dari file ini, tidak memanggil supabase langsung.
import { requireSupabase } from '../lib/supabase';

// =====================================================================
// Presensi
// =====================================================================

// Urutan & label status. Nilai harus sama persis dengan CHECK di 001_init_schema.sql.
export const ATTENDANCE_STATUSES = [
  { value: 'hadir', label: 'Hadir', short: 'H' },
  { value: 'izin', label: 'Izin', short: 'I' },
  { value: 'sakit', label: 'Sakit', short: 'S' },
  { value: 'alpa', label: 'Alpa', short: 'A' },
];

// Tanggal hari ini dalam format kolom `date` (YYYY-MM-DD), memakai zona waktu HP.
// Sengaja tidak memakai toISOString() karena itu UTC: jam 00.00–06.59 WIB akan jadi tanggal kemarin.
export function todayDateString(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

// '2026-10-19' → 'Senin, 19 Okt 2026'
export function formatSessionDate(dateString) {
  const [y, m, d] = dateString.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Hitung jumlah tiap status dari array record → { hadir, izin, sakit, alpa, total }.
export function countAttendance(records) {
  const counts = { hadir: 0, izin: 0, sakit: 0, alpa: 0, total: 0 };
  for (const record of records) {
    if (record.status in counts) counts[record.status] += 1;
    counts.total += 1;
  }
  return counts;
}

// Guru: daftar pertemuan satu kelas, terbaru di atas, beserta ringkasan statusnya.
export async function getAttendanceSessions(classId) {
  const { data, error } = await requireSupabase()
    .from('attendance_sessions')
    .select('*, records:attendance_records(status)')
    .eq('class_id', classId)
    .order('meeting_number', { ascending: false });
  if (error) throw error;
  return data.map(({ records, ...session }) => ({ ...session, counts: countAttendance(records) }));
}

// Nomor pertemuan berikutnya untuk kelas ini (1 jika belum ada).
export async function getNextMeetingNumber(classId) {
  const { data, error } = await requireSupabase()
    .from('attendance_sessions')
    .select('meeting_number')
    .eq('class_id', classId)
    .order('meeting_number', { ascending: false })
    .limit(1);
  if (error) throw error;
  return (data[0]?.meeting_number ?? 0) + 1;
}

// Guru: buat pertemuan baru. Error 23505 = nomor pertemuan sudah dipakai di kelas ini.
export async function createAttendanceSession({ classId, meetingNumber, sessionDate, topic }) {
  const { data, error } = await requireSupabase()
    .from('attendance_sessions')
    .insert({
      class_id: classId,
      meeting_number: meetingNumber,
      session_date: sessionDate ?? todayDateString(),
      topic: topic?.trim() || null,
    })
    .select()
    .single();
  if (error) {
    if (error.code === '23505') throw new Error(`Pertemuan ke-${meetingNumber} sudah ada di kelas ini.`);
    throw error;
  }
  return data;
}

export async function deleteAttendanceSession(sessionId) {
  const { error } = await requireSupabase().from('attendance_sessions').delete().eq('id', sessionId);
  if (error) throw error;
}

// Guru: semua siswa di kelas + status mereka di satu pertemuan.
// Siswa yang belum dicatat diberi status 'hadir' (belum tersimpan, isSaved = false).
// Hasil: [{ student: { id, full_name, nis, avatar_url }, status, note, isSaved }], urut nama.
export async function getSessionAttendance(sessionId, classId) {
  const db = requireSupabase();
  const [members, records] = await Promise.all([
    db.from('class_members').select('student:profiles(id, full_name, nis, avatar_url)').eq('class_id', classId),
    db.from('attendance_records').select('student_id, status, note').eq('session_id', sessionId),
  ]);
  if (members.error) throw members.error;
  if (records.error) throw records.error;

  const byStudent = new Map(records.data.map((record) => [record.student_id, record]));
  return members.data
    .map(({ student }) => {
      const record = byStudent.get(student.id);
      return {
        student,
        status: record?.status ?? 'hadir',
        note: record?.note ?? '',
        isSaved: Boolean(record),
      };
    })
    .sort((a, b) => a.student.full_name.localeCompare(b.student.full_name, 'id'));
}

// Guru: simpan presensi satu pertemuan sekaligus.
// entries: [{ studentId, status, note }]. Baris yang sudah ada diperbarui (upsert).
export async function saveAttendance(sessionId, entries) {
  if (!entries.length) return;
  const rows = entries.map(({ studentId, status, note }) => ({
    session_id: sessionId,
    student_id: studentId,
    status,
    note: note?.trim() || null,
  }));
  const { error } = await requireSupabase()
    .from('attendance_records')
    .upsert(rows, { onConflict: 'session_id,student_id' });
  if (error) throw error;
}

// Riwayat kehadiran satu siswa di satu kelas (dipakai guru di Detail Presensi Siswa,
// dan siswa untuk melihat kehadirannya sendiri).
// Hasil: { history: [{ session, status | null, note }], counts } — status null = belum dicatat.
export async function getStudentAttendance(classId, studentId) {
  const { data, error } = await requireSupabase()
    .from('attendance_sessions')
    .select('id, meeting_number, session_date, topic, records:attendance_records(status, note, student_id)')
    .eq('class_id', classId)
    .eq('records.student_id', studentId)
    .order('meeting_number', { ascending: false });
  if (error) throw error;

  const history = data.map(({ records, ...session }) => ({
    session,
    status: records[0]?.status ?? null,
    note: records[0]?.note ?? null,
  }));
  return {
    history,
    counts: countAttendance(history.filter((item) => item.status)),
  };
}