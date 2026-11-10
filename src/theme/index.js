// Token desain RAKSARA — gaya pastel lembut dengan gradasi ungu → pink → oranye.
// Pemilik: PJ-1 (Annisa). Semua layar & komponen mengambil warna, jarak, dan font dari sini.
// Nama token lama tetap dipertahankan supaya layar yang sudah ada tidak rusak.

export const colors = {
  // Utama
  primary: '#7C5CFC', // ungu utama (tombol, ikon aktif, progres)
  primarySoft: '#EFEAFF',
  primaryDark: '#4B32C3', // judul ungu, teks tautan
  pink: '#FF6FB1',
  orange: '#FF9A5C',

  // Teks & permukaan
  dark: '#2A2350', // latar gelap (chip aktif, segmen aktif)
  text: '#2A2350',
  textMuted: '#7A7596',
  border: '#ECE7F7',
  background: '#FFFFFF', // putih (latar kartu, teks di atas latar gelap)
  white: '#FFFFFF',
  canvas: '#F8F5FF', // latar layar
  surface: '#F6F3FD', // kotak abu-ungu sangat muda

  // Status
  success: '#22B07D',
  warning: '#FFB547',
  danger: '#F0506E',

  // Pastel (kartu, badge, kotak info)
  lavender: '#EFE9FF',
  lavenderBorder: '#DED3FF',
  mint: '#E3F8EE',
  mintBorder: '#BFEBD4',
  successDark: '#1F8A5B',
  cream: '#FFF4D6',
  creamBorder: '#FFE3A1',
  creamText: '#8A6100',
  rose: '#FFE8F1',
  roseBorder: '#FFC9DE',
  sky: '#E6F0FF',
  skyBorder: '#C8DBFF',
  skyText: '#2F5AA8',
  peach: '#FFEDE2',
  peachBorder: '#FFD3B8',
  periwinkle: '#DCE6FF',
  violet: '#7C5CFC',
  violetSoft: '#E9E1FF',
};

// Gradasi (dipakai dengan <LinearGradient colors={gradients.primary} />).
export const gradients = {
  primary: ['#8B5CF6', '#D46BD0', '#FF9A6B'], // tombol utama: ungu → pink → oranye
  violet: ['#9B7BFF', '#7C5CFC'],
  sunset: ['#FF9A6B', '#FF6FB1'],
  canvas: ['#F5EFFF', '#FFF1F7', '#FFF6EE'], // latar layar
  card: ['#FFFFFF', '#FBF9FF'],
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radius = {
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
  pill: 999,
};

export const fontSize = {
  caption: 12,
  body: 15,
  subtitle: 17,
  title: 21,
  heading: 26,
  display: 34,
};

// Font Nunito (dimuat di App.js). Pakai fontFamily, jangan digabung dengan fontWeight.
export const fonts = {
  regular: 'Nunito_400Regular',
  semibold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extrabold: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
};

// Bayangan lembut keunguan untuk kartu & tombol.
export const shadow = {
  soft: {
    shadowColor: '#7C5CFC',
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  strong: {
    shadowColor: '#8B5CF6',
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
};