// Query Supabase untuk Pustaka Materi (materi umum untuk semua pengguna). Pemilik: PJ-2.
// Tabel: library_topics, library_items, library_progress, library_questions, library_attempts
// (+ Storage bucket library). Lihat supabase/migrations/005_pustaka.sql.
// Layar hanya memanggil fungsi dari file ini, tidak memanggil supabase langsung.
import { getCurrentUserId, getFileUrl, requireSupabase, uploadFile } from '../lib/supabase';
import { isExternalUrl } from './materi';

export { isExternalUrl, youtubeId, youtubeThumbnail } from './materi';
export { gradeAnswers } from './tugas';

export const LIBRARY_TYPES = ['video', 'audio', 'modul'];

export const LIBRARY_TYPE_LABELS = { video: 'Video', audio: 'Audio', modul: 'Modul' };

export const DEFAULT_SUBJECT = 'Sistem Operasi';

// Kolom library_questions yang boleh dibaca langsung. correct_option & explanation disembunyikan
// oleh 005_pustaka.sql — jangan pakai select('*') di tabel ini.
const QUESTION_COLUMNS = 'id, topic_id, question_text, options, sort_order';

const countByType = (items) =>
  LIBRARY_TYPES.reduce((counts, type) => ({ ...counts, [type]: items.filter((item) => item.type === type).length }), {});

// ---------------------------------------------------------------------
// Pengguna (siswa, guru, dan pratinjau admin)
// ---------------------------------------------------------------------

// Semua topik yang terlihat (admin juga melihat draf), beserta progres pengguna yang login.
// Hasil: [{ ...topic, itemCount, typeCounts: { video, audio, modul }, questionCount, completedCount,
//           attempt: { score, best_score, attempt_count, submitted_at } | null }]
export async function getLibraryTopics() {
  const db = requireSupabase();
  const userId = await getCurrentUserId();
  const [topics, progress, attempts] = await Promise.all([
    db
      .from('library_topics')
      .select('*, items:library_items(id, type), questions:library_questions(id)')
      .order('sort_order')
      .order('created_at'),
    db.from('library_progress').select('item_id').eq('user_id', userId),
    db.from('library_attempts').select('topic_id, score, best_score, attempt_count, submitted_at').eq('user_id', userId),
  ]);
  for (const result of [topics, progress, attempts]) if (result.error) throw result.error;

  const done = new Set(progress.data.map((row) => row.item_id));
  const attemptByTopic = new Map(attempts.data.map((row) => [row.topic_id, row]));
  return topics.data.map(({ items, questions, ...topic }) => ({
    ...topic,
    itemCount: items.length,
    typeCounts: countByType(items),
    questionCount: questions.length,
    completedCount: items.filter((item) => done.has(item.id)).length,
    attempt: attemptByTopic.get(topic.id) ?? null,
  }));
}

// Detail satu topik untuk layar Detail Topik.
// Hasil: { topic, items: [{ ...item, is_completed }], questionCount, attempt | null, position, total }
//   position/total: urutan topik ini di antara topik yang terlihat ("Topik 2/8").
export async function getLibraryTopicDetail(topicId) {
  const db = requireSupabase();
  const userId = await getCurrentUserId();
  const [topic, items, questions, attempt, siblings] = await Promise.all([
    db.from('library_topics').select('*').eq('id', topicId).single(),
    db
      .from('library_items')
      .select('*, library_progress(completed_at)')
      .eq('topic_id', topicId)
      .eq('library_progress.user_id', userId)
      .order('sort_order')
      .order('created_at'),
    db.from('library_questions').select('id').eq('topic_id', topicId),
    db.from('library_attempts').select('*').eq('topic_id', topicId).eq('user_id', userId).maybeSingle(),
    db.from('library_topics').select('id').order('sort_order').order('created_at'),
  ]);
  for (const result of [topic, items, questions, attempt, siblings]) if (result.error) throw result.error;

  return {
    topic: topic.data,
    items: items.data.map(({ library_progress: progress, ...item }) => ({ ...item, is_completed: progress.length > 0 })),
    questionCount: questions.data.length,
    attempt: attempt.data ?? null,
    position: siblings.data.findIndex((row) => row.id === topicId) + 1,
    total: siblings.data.length,
  };
}

// Detail satu materi untuk layar Materi Pustaka.
// Hasil: { item (+topic), position, total, previous, next, isCompleted }
export async function getLibraryItemDetail(itemId) {
  const db = requireSupabase();
  const userId = await getCurrentUserId();

  const { data: item, error } = await db
    .from('library_items')
    .select('*, topic:library_topics(id, title, subject, is_published)')
    .eq('id', itemId)
    .single();
  if (error) throw error;

  const [siblings, progress] = await Promise.all([
    db.from('library_items').select('id, title, type').eq('topic_id', item.topic_id).order('sort_order').order('created_at'),
    db.from('library_progress').select('id').eq('item_id', itemId).eq('user_id', userId).maybeSingle(),
  ]);
  if (siblings.error) throw siblings.error;
  if (progress.error) throw progress.error;

  const index = siblings.data.findIndex((row) => row.id === itemId);
  return {
    item,
    position: index + 1,
    total: siblings.data.length,
    previous: siblings.data[index - 1] ?? null,
    next: siblings.data[index + 1] ?? null,
    isCompleted: Boolean(progress.data),
  };
}

// Signed URL untuk berkas di bucket, atau URL video apa adanya.
export function getLibraryFileUrl(item) {
  return getFileUrl('library', item.file_url);
}

export async function setLibraryItemCompleted(itemId, isCompleted = true) {
  const db = requireSupabase();
  const userId = await getCurrentUserId();
  const { error } = isCompleted
    ? await db
        .from('library_progress')
        .upsert({ item_id: itemId, user_id: userId }, { onConflict: 'item_id,user_id', ignoreDuplicates: true })
    : await db.from('library_progress').delete().eq('item_id', itemId).eq('user_id', userId);
  if (error) throw error;
}

// ---------------------------------------------------------------------
// Latihan soal per topik
// ---------------------------------------------------------------------

// Soal tanpa kunci jawaban (Latihan Pustaka).
export async function getLibraryQuestions(topicId) {
  const { data, error } = await requireSupabase()
    .from('library_questions')
    .select(QUESTION_COLUMNS)
    .eq('topic_id', topicId)
    .order('sort_order')
    .order('id');
  if (error) throw error;
  return data;
}

// Soal + correct_option + explanation. Hanya untuk admin, atau pengguna yang sudah mengerjakan.
export async function getLibraryQuestionsWithAnswers(topicId) {
  const { data, error } = await requireSupabase().rpc('get_library_questions_with_answers', { p_topic_id: topicId });
  if (error) throw error;
  return data;
}

// answers: { [questionId]: 'B', ... }. Nilai dihitung di server; hasilnya baris library_attempts.
export async function submitLibraryQuiz(topicId, answers) {
  const { data, error } = await requireSupabase().rpc('submit_library_quiz', { p_topic_id: topicId, p_answers: answers });
  if (error) throw error;
  return data;
}

export async function getMyLibraryAttempt(topicId) {
  const userId = await getCurrentUserId();
  const { data, error } = await requireSupabase()
    .from('library_attempts')
    .select('*')
    .eq('topic_id', topicId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// ---------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------

// Hasil: { topics, published, videos, audios, modules, questions, learners, attempts, avg_score }
export async function getLibraryStats() {
  const { data, error } = await requireSupabase().rpc('get_library_stats');
  if (error) throw error;
  return data;
}

// Simpan urutan baru (tombol naik/turun): sort_order = posisi 1..n, hanya baris yang berubah.
async function saveOrder(table, orderedRows) {
  const db = requireSupabase();
  const changed = orderedRows
    .map((row, index) => ({ id: row.id, before: row.sort_order, after: index + 1 }))
    .filter((row) => row.before !== row.after);
  const results = await Promise.all(changed.map((row) => db.from(table).update({ sort_order: row.after }).eq('id', row.id)));
  for (const result of results) if (result.error) throw result.error;
}

async function nextSortOrder(table, column, value) {
  let query = requireSupabase().from(table).select('sort_order').order('sort_order', { ascending: false }).limit(1);
  if (column) query = query.eq(column, value);
  const { data, error } = await query;
  if (error) throw error;
  return (data[0]?.sort_order ?? 0) + 1;
}

// Hapus berkas di Storage (jika berupa path, bukan URL). Kegagalan diabaikan.
export async function removeLibraryFiles(fileUrls) {
  const paths = fileUrls.filter((value) => value && !isExternalUrl(value));
  if (paths.length) await requireSupabase().storage.from('library').remove(paths);
}

// Topik ------------------------------------------------------------------

export async function getLibraryTopic(topicId) {
  const { data, error } = await requireSupabase().from('library_topics').select('*').eq('id', topicId).single();
  if (error) throw error;
  return data;
}

// Daftar topik lengkap dengan isinya untuk Kelola Pustaka.
// Hasil: [{ ...topic, itemCount, typeCounts, questionCount }]
export async function getManagedTopics() {
  const { data, error } = await requireSupabase()
    .from('library_topics')
    .select('*, items:library_items(id, type), questions:library_questions(id)')
    .order('sort_order')
    .order('created_at');
  if (error) throw error;
  return data.map(({ items, questions, ...topic }) => ({
    ...topic,
    itemCount: items.length,
    typeCounts: countByType(items),
    questionCount: questions.length,
  }));
}

// Daftar subjek yang sudah dipakai, untuk pilihan di Form Topik.
export async function getLibrarySubjects() {
  const { data, error } = await requireSupabase().from('library_topics').select('subject');
  if (error) throw error;
  return [...new Set([DEFAULT_SUBJECT, ...data.map((row) => row.subject)])];
}

export async function createTopic({ subject, title, description, isPublished = false }) {
  const { data, error } = await requireSupabase()
    .from('library_topics')
    .insert({
      subject: subject?.trim() || DEFAULT_SUBJECT,
      title: title.trim(),
      description: description?.trim() || null,
      is_published: isPublished,
      sort_order: await nextSortOrder('library_topics'),
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// fields memakai nama kolom tabel, mis. { title, is_published }.
export async function updateTopic(topicId, fields) {
  const { data, error } = await requireSupabase().from('library_topics').update(fields).eq('id', topicId).select().single();
  if (error) throw error;
  return data;
}

// Hapus topik beserta materi, soal, progres, hasil latihan (cascade), dan berkasnya di Storage.
export async function deleteTopic(topicId) {
  const db = requireSupabase();
  const { data: items, error: itemsError } = await db.from('library_items').select('file_url').eq('topic_id', topicId);
  if (itemsError) throw itemsError;
  const { error } = await db.from('library_topics').delete().eq('id', topicId);
  if (error) throw error;
  await removeLibraryFiles(items.map((item) => item.file_url)).catch(() => {});
}

export const saveTopicOrder = (orderedTopics) => saveOrder('library_topics', orderedTopics);

// Materi -----------------------------------------------------------------

export async function getLibraryItem(itemId) {
  const { data, error } = await requireSupabase().from('library_items').select('*').eq('id', itemId).single();
  if (error) throw error;
  return data;
}

export async function getTopicItems(topicId) {
  const { data, error } = await requireSupabase()
    .from('library_items')
    .select('*')
    .eq('topic_id', topicId)
    .order('sort_order')
    .order('created_at');
  if (error) throw error;
  return data;
}

// Unggah berkas materi ke library/<topicId>/... Kembalikan path untuk kolom file_url.
export function uploadLibraryFile(topicId, file) {
  return uploadFile('library', topicId, file);
}

export async function createLibraryItem({ topicId, title, description, type, fileUrl }) {
  const { data, error } = await requireSupabase()
    .from('library_items')
    .insert({
      topic_id: topicId,
      title: title.trim(),
      description: description?.trim() || null,
      type,
      file_url: fileUrl,
      sort_order: await nextSortOrder('library_items', 'topic_id', topicId),
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateLibraryItem(itemId, fields) {
  const { data, error } = await requireSupabase().from('library_items').update(fields).eq('id', itemId).select().single();
  if (error) throw error;
  return data;
}

export async function deleteLibraryItem(item) {
  const { error } = await requireSupabase().from('library_items').delete().eq('id', item.id);
  if (error) throw error;
  await removeLibraryFiles([item.file_url]).catch(() => {});
}

export const saveItemOrder = (orderedItems) => saveOrder('library_items', orderedItems);

// Soal -------------------------------------------------------------------

// options: [{ key: 'A', text: '...' }, ...], correctOption: 'A'
export async function createLibraryQuestion({ topicId, questionText, options, correctOption, explanation, sortOrder = 0 }) {
  const { data, error } = await requireSupabase()
    .from('library_questions')
    .insert({
      topic_id: topicId,
      question_text: questionText,
      options,
      correct_option: correctOption,
      explanation: explanation || null,
      sort_order: sortOrder,
    })
    .select(QUESTION_COLUMNS)
    .single();
  if (error) throw error;
  return data;
}

// fields memakai nama kolom tabel, mis. { question_text, options, correct_option }.
export async function updateLibraryQuestion(questionId, fields) {
  const { data, error } = await requireSupabase()
    .from('library_questions')
    .update(fields)
    .eq('id', questionId)
    .select(QUESTION_COLUMNS)
    .single();
  if (error) throw error;
  return data;
}

export async function deleteLibraryQuestion(questionId) {
  const { error } = await requireSupabase().from('library_questions').delete().eq('id', questionId);
  if (error) throw error;
}
