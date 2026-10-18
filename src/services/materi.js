// Query Supabase untuk modul materi. Pemilik: PJ-2.
// Tabel: materials, material_progress (+ Storage bucket materials).
// Layar hanya memanggil fungsi dari file ini, tidak memanggil supabase langsung.
import { getCurrentUserId, getFileUrl, requireSupabase, uploadFile } from '../lib/supabase';

export const MATERIAL_TYPES = ['gambar', 'video', 'modul'];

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

// Daftar materi + status selesai milik siswa yang login (Daftar Materi siswa).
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

export async function getMaterial(materialId) {
  const { data, error } = await requireSupabase()
    .from('materials')
    .select('*')
    .eq('id', materialId)
    .single();
  if (error) throw error;
  return data;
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

// Hapus baris materi dan file-nya di Storage (jika berupa path, bukan URL).
export async function deleteMaterial(material) {
  const supabase = requireSupabase();
  const { error } = await supabase.from('materials').delete().eq('id', material.id);
  if (error) throw error;

  if (material.file_url && !/^https?:\/\//.test(material.file_url)) {
    await supabase.storage.from('materials').remove([material.file_url]);
  }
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
