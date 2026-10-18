// Client Supabase untuk seluruh aplikasi. Pemilik: PJ-2.
// Referensi: https://supabase.com/docs/guides/getting-started/quickstarts/expo-react-native
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

if (!isSupabaseConfigured) {
  console.warn(
    '[supabase] .env belum diisi. Salin .env.example menjadi .env, isi nilainya, lalu jalankan `npx expo start --clear`.'
  );
}

// null jika .env belum diisi, supaya aplikasi tetap bisa dibuka untuk mengerjakan tampilan.
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

// Dipakai services: lempar error yang jelas (bukan "cannot read property of null") saat .env kosong.
export function requireSupabase() {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi. Isi .env lalu jalankan ulang aplikasi.');
  return supabase;
}

// Id pengguna yang sedang login, dibaca dari sesi lokal (tanpa request ke server).
export async function getCurrentUserId() {
  const { data } = await requireSupabase().auth.getSession();
  const userId = data.session?.user?.id;
  if (!userId) throw new Error('Kamu belum login.');
  return userId;
}

// Unggah file dari picker (expo-document-picker / expo-image-picker) ke Storage.
// file: { uri, name | fileName, mimeType }. Mengembalikan path di dalam bucket.
export async function uploadFile(bucket, folder, file) {
  const name = (file.name ?? file.fileName ?? file.uri.split('/').pop()).replace(/[^\w.-]+/g, '_');
  const path = `${folder}/${Date.now()}-${name}`;
  const body = await (await fetch(file.uri)).arrayBuffer();

  const { error } = await requireSupabase()
    .storage.from(bucket)
    .upload(path, body, { contentType: file.mimeType ?? 'application/octet-stream' });
  if (error) throw error;
  return path;
}

// URL sementara (default 1 jam) untuk membuka file di bucket private.
// URL penuh (mis. YouTube) dikembalikan apa adanya.
export async function getFileUrl(bucket, pathOrUrl, expiresIn = 3600) {
  if (!pathOrUrl) return null;
  if (/^https?:\/\//.test(pathOrUrl)) return pathOrUrl;

  const { data, error } = await requireSupabase().storage.from(bucket).createSignedUrl(pathOrUrl, expiresIn);
  if (error) throw error;
  return data.signedUrl;
}
