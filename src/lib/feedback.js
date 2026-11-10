// Efek suara + getar untuk momen penting. Pemilik: PJ-1.
// Suara dibuat sendiri (assets/sounds/*.wav, bebas hak cipta), diputar dengan expo-audio.
//
// Pemakaian:  import { playFeedback } from '../../lib/feedback';
//             playFeedback('kirim');
//
//   'kirim'   — siswa mengirim / mengumpulkan tugas
//   'latihan' — latihan soal selesai dikumpulkan
//   'simpan'  — guru menyimpan data (presensi, jadwal, pengumuman, tugas, materi, nilai)
//   'materi'  — materi ditandai selesai
//
// Tidak pernah melempar error: kalau suara/getar gagal (mis. HP mode senyap), aplikasi tetap jalan.
import { createAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';

const SOURCES = {
  kirim: require('../../assets/sounds/kirim.wav'),
  latihan: require('../../assets/sounds/latihan.wav'),
  simpan: require('../../assets/sounds/simpan.wav'),
  materi: require('../../assets/sounds/materi.wav'),
};

const VOLUME = 0.7;
const players = {};

function getPlayer(kind) {
  if (!players[kind]) {
    const player = createAudioPlayer(SOURCES[kind]);
    player.volume = VOLUME;
    players[kind] = player;
  }
  return players[kind];
}

// Siapkan semua suara lebih awal supaya tidak ada jeda saat pertama diputar.
function preload() {
  for (const kind of Object.keys(SOURCES)) {
    try {
      getPlayer(kind);
    } catch {
      // Abaikan: suara akan dicoba lagi saat diputar.
    }
  }
}
preload();

export function playFeedback(kind) {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

  if (!SOURCES[kind]) return;
  try {
    const player = getPlayer(kind);
    // Putar dari awal walau suara yang sama baru saja diputar.
    Promise.resolve(player.seekTo(0))
      .catch(() => {})
      .finally(() => {
        try {
          player.play();
        } catch {
          // Diam saja kalau gagal diputar.
        }
      });
  } catch {
    // Diam saja kalau pemutar tidak bisa dibuat.
  }
}