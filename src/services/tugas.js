// Query Supabase untuk modul tugas. Pemilik: PJ-2.
// Tabel: assignments, questions, submissions (+ Storage bucket submissions).
// Layar hanya memanggil fungsi dari file ini, tidak memanggil supabase langsung.
import { getCurrentUserId, getFileUrl, requireSupabase, uploadFile } from '../lib/supabase';

export const ASSIGNMENT_TYPES = ['tugas', 'latihan'];

// Kolom questions yang boleh dibaca langsung. correct_option & explanation disembunyikan
// oleh 002_rls.sql — jangan pakai select('*') di tabel questions.
const QUESTION_COLUMNS = 'id, assignment_id, question_text, options, points, sort_order';

// ---------------------------------------------------------------------
// Status pengumpulan (dihitung, tidak disimpan — lihat catatan submissions di 001)
// ---------------------------------------------------------------------

// 'belum' | 'menunggu' | 'dinilai'
export function getSubmissionStatus(submission) {
  if (!submission) return 'belum';
  return submission.score === null ? 'menunggu' : 'dinilai';
}

export function isLate(submission, assignment) {
  if (!submission || !assignment?.deadline) return false;
  return new Date(submission.submitted_at) > new Date(assignment.deadline);
}

export function isPastDeadline(assignment) {
  return Boolean(assignment?.deadline) && new Date() > new Date(assignment.deadline);
}

// Predikat nilai dari persen (KKM 70, sama dengan services/progres.js).
export function scoreLabel(percent) {
  if (percent === null || percent === undefined) return null;
  if (percent >= 90) return 'Sangat baik';
  if (percent >= 80) return 'Baik';
  if (percent >= 70) return 'Cukup';
  return 'Perlu diperbaiki';
}

// 'abc/uid/1729500000000-tugas2_dinda.pdf' → 'tugas2_dinda.pdf'
export function fileNameFromPath(path) {
  if (!path) return null;
  return path.split('/').pop().replace(/^\d{10,}-/, '');
}

// Nomor urut tugas di kelasnya, 2 digit: 1 → '01'.
export const formatNumber = (number) => String(number).padStart(2, '0');

// Bandingkan jawaban siswa dengan kunci (soal dari getQuestionsWithAnswers).
// Hasil: { items: [{ question, answer, correct }], correctCount, wrongCount }
export function gradeAnswers(questions, answers) {
  const items = questions.map((question) => {
    const answer = answers?.[question.id] ?? null;
    return { question, answer, correct: answer === question.correct_option };
  });
  const correctCount = items.filter((item) => item.correct).length;
  return { items, correctCount, wrongCount: items.length - correctCount };
}

// ---------------------------------------------------------------------
// Assignments (siswa & guru)
// ---------------------------------------------------------------------

// Daftar tugas/latihan satu kelas, tenggat terdekat di atas. type opsional: 'tugas' | 'latihan'.
export async function getAssignments(classId, type) {
  let query = requireSupabase()
    .from('assignments')
    .select('*, material:materials(id, title)')
    .eq('class_id', classId)
    .order('deadline', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false });
  if (type) query = query.eq('type', type);

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

// Daftar tugas + pengumpulan siswa yang login (Daftar Tugas / Tugas Terkumpul siswa).
// Hasil: [{ ...assignment, submission: {...} | null, status: 'belum' | 'menunggu' | 'dinilai' }]
export async function getAssignmentsWithMySubmission(classId) {
  const studentId = await getCurrentUserId();
  const { data, error } = await requireSupabase()
    .from('assignments')
    .select('*, material:materials(id, title), submissions(id, file_url, score, feedback, submitted_at, graded_at)')
    .eq('class_id', classId)
    .eq('submissions.student_id', studentId)
    .order('deadline', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false });
  if (error) throw error;

  return data.map(({ submissions, ...assignment }) => {
    const submission = submissions[0] ?? null;
    return { ...assignment, submission, status: getSubmissionStatus(submission) };
  });
}

// Siswa: tugas & latihan dari SEMUA kelas yang diikuti (tab Tugas), tenggat terdekat di atas.
// Hasil: [{ ...assignment, class, material, submission | null, status, late }]
export async function getMyAssignments() {
  const studentId = await getCurrentUserId();
  const { data, error } = await requireSupabase()
    .from('assignments')
    .select(
      '*, class:classes(id, name, subject), material:materials(id, title), submissions(id, file_url, answers, score, feedback, submitted_at, graded_at)'
    )
    .eq('submissions.student_id', studentId)
    .order('deadline', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false });
  if (error) throw error;

  return data.map(({ submissions, ...assignment }) => {
    const submission = submissions[0] ?? null;
    return { ...assignment, submission, status: getSubmissionStatus(submission), late: isLate(submission, assignment) };
  });
}

// Detail satu tugas untuk siswa maupun guru.
// Hasil: { assignment (+class, material), number, submission, status, late }
//   number: urutan tugas di kelasnya (berdasarkan waktu dibuat); submission: milik siswa yang login.
export async function getAssignmentDetail(assignmentId) {
  const db = requireSupabase();
  const userId = await getCurrentUserId();

  const { data: assignment, error } = await db
    .from('assignments')
    .select('*, class:classes(id, name, subject), material:materials(id, title)')
    .eq('id', assignmentId)
    .single();
  if (error) throw error;

  const [siblings, mine] = await Promise.all([
    db.from('assignments').select('id').eq('class_id', assignment.class_id).order('created_at'),
    db.from('submissions').select('*').eq('assignment_id', assignmentId).eq('student_id', userId).maybeSingle(),
  ]);
  if (siblings.error) throw siblings.error;
  if (mine.error) throw mine.error;

  const submission = mine.data ?? null;
  return {
    assignment,
    number: siblings.data.findIndex((item) => item.id === assignmentId) + 1,
    submission,
    status: getSubmissionStatus(submission),
    late: isLate(submission, assignment),
  };
}

export async function getAssignment(assignmentId) {
  const { data, error } = await requireSupabase()
    .from('assignments')
    .select('*, material:materials(id, title)')
    .eq('id', assignmentId)
    .single();
  if (error) throw error;
  return data;
}

// Lampiran dari guru tersimpan di bucket 'materials'.
export function getAttachmentUrl(assignment) {
  return getFileUrl('materials', assignment.attachment_url);
}

// ---------------------------------------------------------------------
// Assignments (guru)
// ---------------------------------------------------------------------

export function uploadAttachment(classId, file) {
  return uploadFile('materials', classId, file);
}

// fields: { classId, materialId?, title, description?, type, deadline? (Date | ISO), maxScore?, attachmentUrl? }
export async function createAssignment({
  classId,
  materialId,
  title,
  description,
  type,
  deadline,
  maxScore = 100,
  attachmentUrl,
}) {
  const { data, error } = await requireSupabase()
    .from('assignments')
    .insert({
      class_id: classId,
      material_id: materialId || null,
      title,
      description: description || null,
      type,
      deadline: deadline ? new Date(deadline).toISOString() : null,
      max_score: maxScore,
      attachment_url: attachmentUrl || null,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// fields memakai nama kolom tabel, mis. { title, deadline, max_score }.
export async function updateAssignment(assignmentId, fields) {
  const { data, error } = await requireSupabase()
    .from('assignments')
    .update(fields)
    .eq('id', assignmentId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteAssignment(assignmentId) {
  const { error } = await requireSupabase().from('assignments').delete().eq('id', assignmentId);
  if (error) throw error;
}

// ---------------------------------------------------------------------
// Questions
// ---------------------------------------------------------------------

// Soal tanpa kunci jawaban (Latihan Soal siswa).
export async function getQuestions(assignmentId) {
  const { data, error } = await requireSupabase()
    .from('questions')
    .select(QUESTION_COLUMNS)
    .eq('assignment_id', assignmentId)
    .order('sort_order')
    .order('id');
  if (error) throw error;
  return data;
}

// Soal + correct_option + explanation. Hanya untuk guru kelas, atau siswa yang sudah
// mengumpulkan (Hasil Latihan). Selain itu server menolak dengan error.
export async function getQuestionsWithAnswers(assignmentId) {
  const { data, error } = await requireSupabase().rpc('get_questions_with_answers', {
    p_assignment_id: assignmentId,
  });
  if (error) throw error;
  return data;
}

// options: [{ key: 'A', text: '...' }, ...], correctOption: 'A'
export async function createQuestion({
  assignmentId,
  questionText,
  options,
  correctOption,
  explanation,
  points = 1,
  sortOrder = 0,
}) {
  const { data, error } = await requireSupabase()
    .from('questions')
    .insert({
      assignment_id: assignmentId,
      question_text: questionText,
      options,
      correct_option: correctOption,
      explanation: explanation || null,
      points,
      sort_order: sortOrder,
    })
    .select(QUESTION_COLUMNS)
    .single();
  if (error) throw error;
  return data;
}

// fields memakai nama kolom tabel, mis. { question_text, options, correct_option }.
export async function updateQuestion(questionId, fields) {
  const { data, error } = await requireSupabase()
    .from('questions')
    .update(fields)
    .eq('id', questionId)
    .select(QUESTION_COLUMNS)
    .single();
  if (error) throw error;
  return data;
}

export async function deleteQuestion(questionId) {
  const { error } = await requireSupabase().from('questions').delete().eq('id', questionId);
  if (error) throw error;
}

// ---------------------------------------------------------------------
// Submissions (siswa)
// ---------------------------------------------------------------------

// Pengumpulan milik siswa yang login untuk satu tugas, atau null.
export async function getMySubmission(assignmentId) {
  const studentId = await getCurrentUserId();
  const { data, error } = await requireSupabase()
    .from('submissions')
    .select('*')
    .eq('assignment_id', assignmentId)
    .eq('student_id', studentId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// Kumpul (atau kumpul ulang) tugas berkas. file dari expo-document-picker / expo-image-picker.
// Mengumpulkan ulang menghapus nilai lama (status kembali "menunggu dinilai").
export async function submitTugas(assignmentId, file) {
  const studentId = await getCurrentUserId();
  const path = await uploadFile('submissions', `${assignmentId}/${studentId}`, file);

  const { data, error } = await requireSupabase()
    .from('submissions')
    .upsert(
      { assignment_id: assignmentId, student_id: studentId, file_url: path },
      { onConflict: 'assignment_id,student_id' }
    )
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Kumpul latihan. answers: { [questionId]: 'B', ... }
// Nilai dihitung di server; hasilnya baris submissions lengkap dengan score.
export async function submitLatihan(assignmentId, answers) {
  const { data, error } = await requireSupabase().rpc('submit_latihan', {
    p_assignment_id: assignmentId,
    p_answers: answers,
  });
  if (error) throw error;
  return data;
}

// Batalkan pengumpulan yang belum dinilai.
export async function cancelSubmission(submissionId) {
  const { error } = await requireSupabase().from('submissions').delete().eq('id', submissionId);
  if (error) throw error;
}

export function getSubmissionFileUrl(submission) {
  return getFileUrl('submissions', submission.file_url);
}

// ---------------------------------------------------------------------
// Submissions (guru)
// ---------------------------------------------------------------------

// Guru: tugas satu kelas + ringkasan pengumpulan (Pilih Tugas Penilaian).
// Hasil: { memberCount, assignments: [{ ...assignment, material, submittedCount, toGradeCount, questionCount }] }
export async function getClassAssignmentsSummary(classId) {
  const db = requireSupabase();
  const [assignments, members] = await Promise.all([
    db
      .from('assignments')
      .select('*, material:materials(id, title), submissions(id, score), questions(id)')
      .eq('class_id', classId)
      .order('created_at', { ascending: false }),
    db.from('class_members').select('id', { count: 'exact', head: true }).eq('class_id', classId),
  ]);
  if (assignments.error) throw assignments.error;
  if (members.error) throw members.error;

  return {
    memberCount: members.count ?? 0,
    assignments: assignments.data.map(({ submissions, questions, ...assignment }) => ({
      ...assignment,
      submittedCount: submissions.length,
      toGradeCount: submissions.filter((row) => row.score === null).length,
      questionCount: questions.length,
    })),
  };
}

// Semua siswa di kelas beserta status pengumpulannya (Daftar Pengumpulan).
// Siswa yang belum mengumpulkan tetap muncul dengan submission null.
// Hasil: [{ student: { id, full_name, nis, avatar_url }, submission, status, late }]
export async function getSubmissionList(assignment) {
  const supabase = requireSupabase();
  const [members, submissions] = await Promise.all([
    supabase
      .from('class_members')
      .select('student:profiles(id, full_name, nis, avatar_url)')
      .eq('class_id', assignment.class_id),
    supabase.from('submissions').select('*').eq('assignment_id', assignment.id),
  ]);
  if (members.error) throw members.error;
  if (submissions.error) throw submissions.error;

  const byStudent = new Map(submissions.data.map((row) => [row.student_id, row]));
  return members.data
    .map(({ student }) => {
      const submission = byStudent.get(student.id) ?? null;
      return {
        student,
        submission,
        status: getSubmissionStatus(submission),
        late: isLate(submission, assignment),
      };
    })
    .sort((a, b) => a.student.full_name.localeCompare(b.student.full_name));
}

// Detail satu pengumpulan untuk dinilai (Detail Penilaian).
export async function getSubmission(submissionId) {
  const { data, error } = await requireSupabase()
    .from('submissions')
    .select('*, student:profiles(id, full_name, nis, avatar_url), assignment:assignments(*)')
    .eq('id', submissionId)
    .single();
  if (error) throw error;
  return data;
}

// Simpan nilai & umpan balik. graded_at diisi otomatis oleh server.
export async function gradeSubmission(submissionId, { score, feedback }) {
  const { data, error } = await requireSupabase()
    .from('submissions')
    .update({ score, feedback: feedback || null })
    .eq('id', submissionId)
    .select()
    .single();
  if (error) throw error;
  return data;
}
