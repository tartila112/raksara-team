// Pasangan warna pastel untuk ikon, kartu, dan lencana. Pemilik: PJ-1.
// toneFor('Matematika') selalu memberi warna yang sama untuk mapel/kelas yang sama,
// jadi tiap mata pelajaran punya warna sendiri di seluruh aplikasi.
import { colors } from './index';

export const TONES = {
  lavender: { bg: colors.lavender, border: colors.lavenderBorder, color: colors.primary, ink: colors.primaryDark },
  mint: { bg: colors.mint, border: colors.mintBorder, color: colors.success, ink: colors.successDark },
  cream: { bg: colors.cream, border: colors.creamBorder, color: '#E0A000', ink: colors.creamText },
  rose: { bg: colors.rose, border: colors.roseBorder, color: colors.pink, ink: '#C2306B' },
  sky: { bg: colors.sky, border: colors.skyBorder, color: '#4A7BD9', ink: colors.skyText },
  peach: { bg: colors.peach, border: colors.peachBorder, color: colors.orange, ink: '#B5541C' },
};

const ORDER = ['lavender', 'sky', 'mint', 'peach', 'rose', 'cream'];

// Teks apa pun (nama mapel, id kelas) → salah satu TONES, selalu sama untuk teks yang sama.
export function toneFor(key) {
  const text = String(key ?? '');
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) % 997;
  return TONES[ORDER[hash % ORDER.length]];
}

// Warna status presensi.
export const ATTENDANCE_TONES = {
  hadir: TONES.mint,
  izin: TONES.sky,
  sakit: TONES.cream,
  alpa: TONES.rose,
};