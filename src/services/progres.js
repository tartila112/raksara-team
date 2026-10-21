// Query Supabase untuk modul progres & dashboard. Pemilik: PJ-1 (Annisa).
// Hanya MEMBACA tabel milik modul lain (materials, material_progress, assignments, submissions,
// attendance_sessions, attendance_records) lalu merangkumnya. Tidak menulis apa pun.
import { getCurrentUserId, requireSupabase } from '../lib/supabase';
import { countAttendance } from './administrasi';
import { getSubmissionStatus, isLate } from './tugas';

// Nilai di bawah batas ini (dalam persen dari nilai maksimal) dianggap perlu diperkuat.
export const KKM_PERCENT = 70;

// score 80 dari max_score 100 → 80; score 8 dari 10 → 80. null jika belum dinilai.
export function scorePercent(score, maxScore) {
  if (score === null || score === undefined || !maxScore) return null;
  return Math.round((Number(score) / Number(maxScore)) * 100);
}

function average(numbers) {
  return numbers.length ? Math.round(numbers.reduce((sum, n) => sum + n, 0) / numbers.length) : null;
}

// =====================================================================
// Siswa
// =====================================================================

// Ringkasan belajar siswa yang login dari semua kelas yang diikutinya.
// RLS memastikan hanya kelas tempat ia menjadi anggota yang terbaca.
// Hasil:
// {
//   materials:   { total, completed, percent, items: [{ id, title, class, is_completed }] },
//   assignments: [{ ...assignment, class, material, submission, status, late, percent }],
//   graded:      assignments yang sudah dinilai, terbaru di atas,
//   averageScore: rata-rata persen nilai (null jika belum ada),
//   attendance:  { hadir, izin, sakit, alpa, total, percent },
//   weakMaterials: [{ material, assignments: [...] }]  — materi dari tugas bernilai < KKM
// }
export async function getStudentOverview() {
  const studentId = await getCurrentUserId();
  const db = requireSupabase();

  const [materials, assignments, attendance] = await Promise.all([
    db
      .from('materials')
      .select('id, title, type, class_id, class:classes(id, name, subject), material_progress(is_completed)')
      .eq('material_progress.student_id', studentId)
      .order('sort_order'),
    db
      .from('assignments')
      .select(
        'id, title, type, deadline, max_score, class_id, created_at, class:classes(id, name, subject), material:materials(id, title), submissions(id, score, feedback, submitted_at, graded_at)'
      )
      .eq('submissions.student_id', studentId)
      .order('deadline', { ascending: true, nullsFirst: false }),
    db.from('attendance_records').select('status').eq('student_id', studentId),
  ]);
  if (materials.error) throw materials.error;
  if (assignments.error) throw assignments.error;
  if (attendance.error) throw attendance.error;

  // Materi
  const materialItems = materials.data.map(({ material_progress: progress, ...material }) => ({
    ...material,
    is_completed: progress[0]?.is_completed ?? false,
  }));
  const completed = materialItems.filter((item) => item.is_completed).length;

  // Tugas & nilai
  const assignmentItems = assignments.data.map(({ submissions, ...assignment }) => {
    const submission = submissions[0] ?? null;
    return {
      ...assignment,
      submission,
      status: getSubmissionStatus(submission),
      late: isLate(submission, assignment),
      percent: scorePercent(submission?.score, assignment.max_score),
    };
  });
  const graded = assignmentItems
    .filter((item) => item.status === 'dinilai')
    .sort((a, b) => new Date(b.submission.graded_at ?? 0) - new Date(a.submission.graded_at ?? 0));

  // Materi yang perlu diperkuat: dikelompokkan per materi dari tugas bernilai di bawah KKM.
  const weak = new Map();
  for (const item of graded) {
    if (item.percent >= KKM_PERCENT || !item.material) continue;
    const entry = weak.get(item.material.id) ?? { material: { ...item.material, class: item.class }, assignments: [] };
    entry.assignments.push(item);
    weak.set(item.material.id, entry);
  }

  const attendanceCounts = countAttendance(attendance.data);

  return {
    materials: {
      total: materialItems.length,
      completed,
      percent: materialItems.length ? Math.round((completed / materialItems.length) * 100) : null,
      items: materialItems,
    },
    assignments: assignmentItems,
    graded,
    averageScore: average(graded.map((item) => item.percent)),
    attendance: {
      ...attendanceCounts,
      percent: attendanceCounts.total ? Math.round((attendanceCounts.hadir / attendanceCounts.total) * 100) : null,
    },
    weakMaterials: [...weak.values()],
  };
}

// Tugas yang belum dikumpulkan dan tenggatnya belum lewat, tenggat terdekat di atas.
export function upcomingAssignments(overview, limit = 3) {
  const now = new Date();
  return overview.assignments
    .filter((item) => item.status === 'belum' && item.deadline && new Date(item.deadline) >= now)
    .slice(0, limit);
}

// =====================================================================
// Guru
// =====================================================================

// Ringkasan untuk Dashboard Guru dari semua kelas yang diajarnya.
// Tidak perlu filter guru: RLS hanya mengembalikan pengumpulan & pertemuan di kelas milik guru ini.
// Hasil: { toGrade: [{ id, submitted_at, student, assignment }], latestSession: {...} | null }
export async function getTeacherOverview() {
  const db = requireSupabase();

  const [toGrade, latestSession] = await Promise.all([
    // Pengumpulan yang belum dinilai, paling lama menunggu di atas.
    db
      .from('submissions')
      .select('id, submitted_at, student:profiles(id, full_name), assignment:assignments(id, title, class_id, deadline, class:classes(id, name))')
      .is('score', null)
      .order('submitted_at', { ascending: true }),
    // Pertemuan terakhir yang dicatat presensinya.
    db
      .from('attendance_sessions')
      .select('id, meeting_number, session_date, topic, class:classes(id, name), records:attendance_records(status)')
      .order('session_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(1),
  ]);
  if (toGrade.error) throw toGrade.error;
  if (latestSession.error) throw latestSession.error;

  const session = latestSession.data[0];
  return {
    toGrade: toGrade.data,
    latestSession: session ? { ...session, counts: countAttendance(session.records) } : null,
  };
}

// Rekap satu kelas per siswa: kehadiran, nilai, dan materi selesai (layar Rekap).
// Hasil: { totals: { sessions, assignments, materials }, rows: [...] } — rows urut nama.
export async function getClassRecap(classId) {
  const db = requireSupabase();

  const [members, sessions, attendance, assignments, submissions, materials, progress] = await Promise.all([
    db.from('class_members').select('student:profiles(id, full_name, nis)').eq('class_id', classId),
    db.from('attendance_sessions').select('id', { count: 'exact', head: true }).eq('class_id', classId),
    db
      .from('attendance_records')
      .select('student_id, status, session:attendance_sessions!inner(class_id)')
      .eq('session.class_id', classId),
    db.from('assignments').select('id, max_score').eq('class_id', classId),
    db
      .from('submissions')
      .select('student_id, score, assignment:assignments!inner(class_id, max_score)')
      .eq('assignment.class_id', classId),
    db.from('materials').select('id', { count: 'exact', head: true }).eq('class_id', classId),
    db
      .from('material_progress')
      .select('student_id, material:materials!inner(class_id)')
      .eq('material.class_id', classId)
      .eq('is_completed', true),
  ]);
  for (const result of [members, sessions, attendance, assignments, submissions, materials, progress]) {
    if (result.error) throw result.error;
  }

  const totals = {
    sessions: sessions.count ?? 0,
    assignments: assignments.data.length,
    materials: materials.count ?? 0,
  };

  const rows = members.data
    .filter((row) => row.student)
    .map(({ student }) => {
      const records = attendance.data.filter((row) => row.student_id === student.id);
      const counts = countAttendance(records);
      const mine = submissions.data.filter((row) => row.student_id === student.id);
      const percents = mine
        .map((row) => scorePercent(row.score, row.assignment.max_score))
        .filter((value) => value !== null);
      const materialsDone = progress.data.filter((row) => row.student_id === student.id).length;

      return {
        student,
        attendance: counts,
        // Persen hadir dihitung dari semua pertemuan kelas (yang belum dicatat dianggap tidak hadir).
        attendancePercent: totals.sessions ? Math.round((counts.hadir / totals.sessions) * 100) : null,
        submitted: mine.length,
        averageScore: average(percents),
        materialsDone,
      };
    })
    .sort((a, b) => a.student.full_name.localeCompare(b.student.full_name, 'id'));

  return { totals, rows };
}

// Rekap → teks CSV (dipisah titik koma agar langsung rapi saat dibuka di Excel versi Indonesia).
export function recapToCsv(kelas, recap) {
  const escape = (value) => {
    const text = value === null || value === undefined ? '' : String(value);
    return /[;"\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const header = [
    'No',
    'Nama',
    'NIS',
    'Hadir',
    'Izin',
    'Sakit',
    'Alpa',
    `Kehadiran (%) dari ${recap.totals.sessions} pertemuan`,
    `Tugas dikumpulkan (dari ${recap.totals.assignments})`,
    'Rata-rata nilai (%)',
    `Materi selesai (dari ${recap.totals.materials})`,
  ];
  const lines = recap.rows.map((row, index) =>
    [
      index + 1,
      row.student.full_name,
      row.student.nis,
      row.attendance.hadir,
      row.attendance.izin,
      row.attendance.sakit,
      row.attendance.alpa,
      row.attendancePercent,
      row.submitted,
      row.averageScore,
      row.materialsDone,
    ]
      .map(escape)
      .join(';')
  );
  return [`Rekap ${kelas.name} - ${kelas.subject}`, header.map(escape).join(';'), ...lines].join('\n');
}