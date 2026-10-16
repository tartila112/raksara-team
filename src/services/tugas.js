// Query Supabase untuk modul tugas. Pemilik: PJ-3.
// Tabel: assignments, questions, submissions (+ Storage bucket submissions).
// Layar hanya memanggil fungsi dari file ini, tidak memanggil supabase langsung.
import { supabase } from '../lib/supabase';

// Contoh pola fungsi — hapus setelah ada fungsi asli:
// export async function getContoh(classId) {
//   const { data, error } = await supabase.from('nama_tabel').select('*').eq('class_id', classId);
//   if (error) throw error;
//   return data;
// }

export {};
