// Query Supabase untuk profil pengguna yang sedang login. Pemilik: PJ-1 (Annisa).
// Tabel: profiles. Role, NIS, dan NIP tidak bisa diubah sendiri (dibatasi di 002_rls.sql).
import { getCurrentUserId, requireSupabase } from '../lib/supabase';

// Sama dengan validasi di layar Daftar (DaftarForm.js).
export const PHONE_PATTERN = /^(\+62|62|0)8\d{7,12}$/;

// Ubah data diri. Hanya kolom yang diizinkan RLS: full_name, phone, class_name (+ avatar_url).
// className hanya dikirim untuk siswa; biarkan undefined untuk guru.
export async function updateMyProfile({ fullName, phone, className }) {
  const userId = await getCurrentUserId();
  const fields = {
    full_name: fullName.trim(),
    phone: phone ? phone.replace(/[\s-]/g, '') : null,
  };
  if (className !== undefined) fields.class_name = className.trim() || null;

  const { data, error } = await requireSupabase()
    .from('profiles')
    .update(fields)
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}