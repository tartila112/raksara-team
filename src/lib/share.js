// Bagikan teks (mis. kode kelas) di Android, iOS, dan web. Pemilik: PJ-1.
// Di HP memakai lembar berbagi bawaan (Share.share). Di web, Share.share hanya jalan di browser yang
// mendukung Web Share (umumnya browser HP); di browser laptop teks disalin ke clipboard sebagai gantinya.
import { Platform, Share } from 'react-native';
import { notify } from './dialog';

export async function shareText(message) {
  if (Platform.OS !== 'web') {
    await Share.share({ message });
    return;
  }

  if (navigator.share) {
    try {
      await navigator.share({ text: message });
      return;
    } catch (e) {
      if (e?.name === 'AbortError') return; // pengguna menutup lembar berbagi
    }
  }

  try {
    await navigator.clipboard.writeText(message);
    notify('Teks disalin', 'Tempel (Ctrl+V) di WhatsApp atau aplikasi lain untuk membagikannya.');
  } catch {
    notify('Bagikan teks ini', message);
  }
}
