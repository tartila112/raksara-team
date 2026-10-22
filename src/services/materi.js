// Query Supabase untuk modul materi. Pemilik: PJ-2.
// Tabel: materials, material_progress (+ Storage bucket materials).
// Layar hanya memanggil fungsi dari file ini, tidak memanggil supabase langsung.
import { getCurrentUserId, getFileUrl, requireSupabase, uploadFile } from '../lib/supabase';

export const MATERIAL_TYPES = ['gambar', 'video', 'modul'];

export const MATERIAL_TYPE_LABELS = { gambar: 'Gambar', video: 'Video', modul: 'Modul' };

// ---------------------------------------------------------------------
// Bantuan
// ---------------------------------------------------------------------

export const isExternalUrl = (value) => /^https?:\/\//.test(value ?? '');

// Id video YouTube dari URL watch / youtu.be / shorts / embed, atau null.
export function youtubeId(url) {
  const match = (url ?? '').match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  return match ? match[1] : null;
}

export function youtubeThumbnail(url) {
  const id = youtubeId(url);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
}

// ---------------------------------------------------------------------
// Siswa & guru
// ---------------------------------------------------------------------

// Daftar materi satu kelas, urut sesuai sort_order.
export async function getMaterials(classId) {
  const { data, error } = await requireSupabase()
    .from('materials')
    .select('*')
    .eq('class_id', classId)
    .order('sort_order')
    .order('created_at');
  if (error) throw error;
  return data;
}

// Daftar materi + status selesai milik siswa yang login (satu kelas).
// Hasil: [{ ...material, is_completed, completed_at }]
export async function getMaterialsWithProgress(classId) {
  const studentId = await getCurrentUserId();
  const { data, error } = await requireSupabase()
    .from('materials')
    .select('*, material_progress(is_completed, completed_at)')
    .eq('class_id', classId)
    .eq('material_progress.student_id', studentId)
    .order('sort_order')
    .order('created_at');
  if (error) throw error;

  return data.map(({ material_progress: progress, ...material }) => ({
    ...material,
    is_completed: progress[0]?.is_completed ?? false,
    completed_at: progress[0]?.completed_at ?? null,
  }));
}

// Siswa: materi dari SEMUA kelas yang diikuti (tab Materi), dikelompokkan per kelas.
// RLS hanya mengembalikan materi kelas tempat siswa menjadi anggota.
// Hasil: [{ class: { id, name, subject }, materials: [{ ...material, is_completed }] }]
export async function getMyMaterialsByClass() {
  const studentId = await getCurrentUserId();
  const { data, error } = await requireSupabase()
    .from('materials')
    .select('*, class:classes(id, name, subject), material_progress(is_completed, completed_at)')
    .eq('material_progress.student_id', studentId)
    .order('sort_order')
    .order('created_at');
  if (error) throw error;

  const groups = new Map();
  for (const { material_progress: progress, ...material } of data) {
    const group = groups.get(material.class_id) ?? { class: material.class, materials: [] };
    group.materials.push({
      ...material,
      is_completed: progress[0]?.is_completed ?? false,
      completed_at: progress[0]?.completed_at ?? null,
    });
    groups.set(material.class_id, group);
  }
  return [...groups.values()].sort((a, b) => a.class.name.localeCompare(b.class.name, 'id'));
}

export async function getMaterial(materialId) {
  const { data, error } = await requireSupabase()
    .from('materials')
    .select('*')
    .eq('id', materialId)
    .single();
  if (error) throw error;
  return data;
}

// Detail materi untuk layar Detail/Video Materi.
// Hasil: { material (+class), position, total, next, latihan, isCompleted }
//   position/total: urutan "Bab x/y" di kelasnya; next: materi berikutnya atau null;
//   latihan: latihan pertama yang dikaitkan ke materi ini (assignments.material_id) atau null;
//   isCompleted: status selesai siswa yang login (selalu false untuk guru).
export async function getMaterialDetail(materialId) {
  const db = requireSupabase();
  const userId = await getCurrentUserId();

  const { data: material, error } = await db
    .from('materials')
    .select('*, class:classes(id, name, subject)')
    .eq('id', materialId)
    .single();
  if (error) throw error;

  const [siblings, latihan, progress] = await Promise.all([
    db.from('materials').select('id, title').eq('class_id', material.class_id).order('sort_order').order('created_at'),
    db
      .from('assignments')
      .select('id, title')
      .eq('material_id', materialId)
      .eq('type', 'latihan')
      .order('created_at')
      .limit(1),
    db
      .from('material_progress')
      .select('is_completed')
      .eq('material_id', materialId)
      .eq('student_id', userId)
      .maybeSingle(),
  ]);
  for (const result of [siblings, latihan, progress]) if (result.error) throw result.error;

  const index = siblings.data.findIndex((item) => item.id === materialId);
  return {
    material,
    position: index + 1,
    total: siblings.data.length,
    next: siblings.data[index + 1] ?? null,
    latihan: latihan.data[0] ?? null,
    isCompleted: progress.data?.is_completed ?? false,
  };
}

// URL untuk menampilkan materi: signed URL untuk file di bucket, atau URL video apa adanya.
export function getMaterialUrl(material) {
  return getFileUrl('materials', material.file_url);
}

// ---------------------------------------------------------------------
// Siswa
// ---------------------------------------------------------------------

export async function setMaterialCompleted(materialId, isCompleted = true) {
  const studentId = await getCurrentUserId();
  const { data, error } = await requireSupabase()
    .from('material_progress')
    .upsert(
      {
        material_id: materialId,
        student_id: studentId,
        is_completed: isCompleted,
        completed_at: isCompleted ? new Date().toISOString() : null,
      },
      { onConflict: 'material_id,student_id' }
    )
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ---------------------------------------------------------------------
// Guru
// ---------------------------------------------------------------------

// Unggah file materi (gambar / modul / video lokal) ke materials/<classId>/...
// Kembalikan path untuk disimpan di kolom file_url.
export function uploadMaterialFile(classId, file) {
  return uploadFile('materials', classId, file);
}

// sort_order untuk materi baru: setelah materi terakhir di kelas.
export async function getNextSortOrder(classId) {
  const { data, error } = await requireSupabase()
    .from('materials')
    .select('sort_order')
    .eq('class_id', classId)
    .order('sort_order', { ascending: false })
    .limit(1);
  if (error) throw error;
  return (data[0]?.sort_order ?? 0) + 1;
}

// fields: { classId, title, description, type, fileUrl, sortOrder }
export async function createMaterial({ classId, title, description, type, fileUrl, sortOrder = 0 }) {
  const { data, error } = await requireSupabase()
    .from('materials')
    .insert({
      class_id: classId,
      title,
      description: description || null,
      type,
      file_url: fileUrl,
      sort_order: sortOrder,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// fields memakai nama kolom tabel, mis. { title, description, sort_order }.
export async function updateMaterial(materialId, fields) {
  const { data, error } = await requireSupabase()
    .from('materials')
    .update(fields)
    .eq('id', materialId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Hapus file lama di Storage (jika berupa path, bukan URL). Kegagalan diabaikan.
export async function removeMaterialFile(fileUrl) {
  if (fileUrl && !isExternalUrl(fileUrl)) {
    await requireSupabase().storage.from('materials').remove([fileUrl]);
  }
}

// Hapus baris materi dan file-nya di Storage.
export async function deleteMaterial(material) {
  const { error } = await requireSupabase().from('materials').delete().eq('id', material.id);
  if (error) throw error;
  await removeMaterialFile(material.file_url);
}

// Simpan urutan baru (tombol naik/turun di Kelola Materi): sort_order = posisi 1..n.
// Hanya baris yang urutannya berubah yang diperbarui. Aman walau sort_order lama sama semua.
export async function saveMaterialOrder(orderedMaterials) {
  const db = requireSupabase();
  const changed = orderedMaterials
    .map((material, index) => ({ id: material.id, before: material.sort_order, after: index + 1 }))
    .filter((item) => item.before !== item.after);
  const results = await Promise.all(
    changed.map((item) => db.from('materials').update({ sort_order: item.after }).eq('id', item.id))
  );
  for (const result of results) if (result.error) throw result.error;
}

// Berapa siswa yang sudah menyelesaikan tiap materi di kelas (Kelola Materi guru).
// Hasil: { [materialId]: jumlahSiswaSelesai }
export async function getCompletionCounts(classId) {
  const { data, error } = await requireSupabase()
    .from('material_progress')
    .select('material_id, materials!inner(class_id)')
    .eq('materials.class_id', classId)
    .eq('is_completed', true);
  if (error) throw error;

  return data.reduce((counts, row) => {
    counts[row.material_id] = (counts[row.material_id] ?? 0) + 1;
    return counts;
  }, {});
}
