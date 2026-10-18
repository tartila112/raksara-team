// Login, daftar, dan keluar. Pemilik: PJ-1.
// Supabase Auth hanya menerima email; NIS/NIP diubah ke email lewat RPC get_login_email (001).
// Layar hanya memanggil fungsi dari file ini, tidak memanggil supabase langsung.
import { requireSupabase } from '../lib/supabase';

export const isEmail = (value) => value.includes('@');

// Pesan error Supabase Auth → bahasa Indonesia.
function translateAuthError(error) {
  const message = error?.message ?? '';
  if (/invalid login credentials/i.test(message)) return new Error('Email/NIS/NIP atau password salah.');
  if (/email not confirmed/i.test(message)) return new Error('Email belum dikonfirmasi. Cek kotak masuk emailmu.');
  if (/already registered/i.test(message)) return new Error('Email sudah terdaftar. Silakan masuk.');
  if (/password should be at least/i.test(message)) return new Error('Password minimal 6 karakter.');
  if (/database error saving new user/i.test(message)) {
    return new Error('Gagal menyimpan akun. Pastikan NIS/NIP belum dipakai akun lain.');
  }
  if (/rate limit/i.test(message)) return new Error('Terlalu banyak percobaan. Coba lagi beberapa menit lagi.');
  if (/network request failed/i.test(message)) return new Error('Tidak ada koneksi internet.');
  return error instanceof Error ? error : new Error(message || 'Terjadi kesalahan.');
}

// Email pemilik NIS/NIP, atau null jika belum terdaftar.
async function findEmailByIdentity(identityNumber) {
  const { data, error } = await requireSupabase().rpc('get_login_email', { p_identifier: identityNumber });
  if (error) throw translateAuthError(error);
  return data;
}

// identifier: email, NIS, atau NIP. Mengembalikan profil (berisi role) pengguna yang login.
export async function signIn({ identifier, password }) {
  const supabase = requireSupabase();
  const input = identifier.trim();

  const email = isEmail(input) ? input : await findEmailByIdentity(input);
  if (!email) throw new Error('NIS/NIP belum terdaftar.');

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw translateAuthError(error);

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .single();
  if (profileError) {
    await supabase.auth.signOut();
    throw new Error('Profil akun tidak ditemukan. Hubungi admin.');
  }
  return profile;
}

export async function signOut() {
  await requireSupabase().auth.signOut();
}

// role: 'siswa' | 'guru'. identityNumber = NIS (siswa) atau NIP (guru).
// Akun langsung dikeluarkan setelah dibuat, supaya pengguna masuk lewat layar Login.
// Mengembalikan { needsConfirmation } — true jika project mewajibkan konfirmasi email.
export async function signUp({ role, fullName, identityNumber, email, phone, password }) {
  const supabase = requireSupabase();

  if (await findEmailByIdentity(identityNumber)) {
    throw new Error(`${role === 'siswa' ? 'NIS' : 'NIP'} sudah terdaftar. Silakan masuk.`);
  }

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: {
        role,
        full_name: fullName.trim(),
        [role === 'siswa' ? 'nis' : 'nip']: identityNumber.trim(),
        phone: phone.trim(),
      },
    },
  });
  if (error) throw translateAuthError(error);

  if (data.session) await supabase.auth.signOut();
  return { needsConfirmation: !data.session };
}
