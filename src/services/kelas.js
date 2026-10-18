// Query Supabase untuk modul kelas. Pemilik: PJ-1.
// Tabel: classes, class_members.
// Layar hanya memanggil fungsi dari file ini, tidak memanggil supabase langsung.
import { getCurrentUserId, requireSupabase } from '../lib/supabase';

const CLASS_WITH_TEACHER = '*, teacher:profiles(id, full_name)';

// Siswa: gabung kelas dengan kode dari guru. Mengembalikan id kelas.
// Error dari server sudah berbahasa Indonesia, mis. "Kode kelas tidak ditemukan".
export async function joinClass(code) {
  const { data, error } = await requireSupabase().rpc('join_class', {
    p_code: code.replace(/[\s-]/g, ''),
  });
  if (error) throw error;
  return data;
}

// Guru: buat kelas. class_code dibuat otomatis oleh database.
export async function createClass({ name, subject, academicYear, description }) {
  const teacherId = await getCurrentUserId();
  const { data, error } = await requireSupabase()
    .from('classes')
    .insert({
      teacher_id: teacherId,
      name: name.trim(),
      subject,
      academic_year: academicYear || null,
      description: description || null,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Detail kelas + nama guru.
export async function getClass(classId) {
  const { data, error } = await requireSupabase()
    .from('classes')
    .select(CLASS_WITH_TEACHER)
    .eq('id', classId)
    .single();
  if (error) throw error;
  return data;
}

// Siswa: kelas yang diikuti, terbaru di atas.
export async function getJoinedClasses() {
  const studentId = await getCurrentUserId();
  const { data, error } = await requireSupabase()
    .from('class_members')
    .select(`joined_at, class:classes(${CLASS_WITH_TEACHER})`)
    .eq('student_id', studentId)
    .order('joined_at', { ascending: false });
  if (error) throw error;
  return data.map((row) => row.class);
}

// Guru: kelas yang dibuatnya, terbaru di atas.
export async function getTeachingClasses() {
  const teacherId = await getCurrentUserId();
  const { data, error } = await requireSupabase()
    .from('classes')
    .select('*')
    .eq('teacher_id', teacherId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

// true jika pengguna belum punya kelas sama sekali → tampilkan Gabung Kelas / Buat Kelas dulu.
export async function needsClassOnboarding(role) {
  const userId = await getCurrentUserId();
  const query =
    role === 'guru'
      ? requireSupabase().from('classes').select('id', { count: 'exact', head: true }).eq('teacher_id', userId)
      : requireSupabase().from('class_members').select('id', { count: 'exact', head: true }).eq('student_id', userId);

  const { count, error } = await query;
  if (error) throw error;
  return count === 0;
}
