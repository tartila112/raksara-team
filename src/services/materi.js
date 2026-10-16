// Query Supabase untuk modul materi. Pemilik: PJ-4.
// Tabel: materials, material_progress (+ Storage bucket materials).
// Layar hanya memanggil fungsi dari file ini, tidak memanggil supabase langsung.
import { supabase } from '../lib/supabase';

// Contoh pola fungsi — hapus setelah ada fungsi asli:
// export async function getContoh(classId) {
//   const { data, error } = await supabase.from('nama_tabel').select('*').eq('class_id', classId);
//   if (error) throw error;
//   return data;
// }

export {};
