// Aktivitas belajar harian untuk kartu "Rajin belajar" di Beranda Siswa. Pemilik: PJ-1 (Annisa).
// Hanya MEMBACA: materi kelas yang ditandai selesai, tugas yang dikumpulkan, materi Pustaka yang
// diselesaikan, dan latihan Pustaka yang dikerjakan. Satu hari dihitung aktif jika ada salah satunya.
import { getCurrentUserId, requireSupabase } from '../lib/supabase';

const DAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const LOOKBACK_DAYS = 30;

// Date → '2026-11-10' memakai zona waktu HP.
function dayKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Hasil:
// {
//   week:   [{ key, label: 'Sen', isToday, active }]  — 7 hari terakhir, hari ini paling kanan
//   streak: jumlah hari aktif berturut-turut sampai hari ini (atau sampai kemarin jika hari ini
//           belum belajar, supaya rangkaian tidak langsung "putus" di pagi hari)
//   activeToday: boolean
// }
export async function getStudyActivity() {
  const userId = await getCurrentUserId();
  const db = requireSupabase();
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - LOOKBACK_DAYS);
  const sinceIso = since.toISOString();

  // allSettled: jika salah satu sumber gagal dibaca, sisanya tetap dipakai.
  const results = await Promise.allSettled([
    db
      .from('material_progress')
      .select('completed_at')
      .eq('student_id', userId)
      .eq('is_completed', true)
      .gte('completed_at', sinceIso),
    db.from('submissions').select('submitted_at').eq('student_id', userId).gte('submitted_at', sinceIso),
    db.from('library_progress').select('completed_at').eq('user_id', userId).gte('completed_at', sinceIso),
    db.from('library_attempts').select('submitted_at').eq('user_id', userId).gte('submitted_at', sinceIso),
  ]);

  const activeDays = new Set();
  for (const result of results) {
    if (result.status !== 'fulfilled' || result.value.error) continue;
    for (const row of result.value.data ?? []) {
      const time = row.completed_at ?? row.submitted_at;
      if (time) activeDays.add(dayKey(time));
    }
  }

  const today = new Date();
  const week = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - offset);
    const key = dayKey(date);
    week.push({ key, label: DAY_LABELS[date.getDay()], isToday: offset === 0, active: activeDays.has(key) });
  }

  const activeToday = activeDays.has(dayKey(today));
  let streak = 0;
  const cursor = new Date(today);
  if (!activeToday) cursor.setDate(cursor.getDate() - 1);
  while (activeDays.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return { week, streak, activeToday };
}