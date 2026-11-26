// Dialog konfirmasi & pemberitahuan yang berfungsi di Android, iOS, dan web. Pemilik: PJ-1.
// Alert.alert dari react-native TIDAK berfungsi di web (react-native-web tidak menampilkan apa pun),
// jadi di browser memakai window.confirm / window.alert. Pakai fungsi ini, bukan Alert.alert langsung.
//
//   if (await confirmAction({ title: 'Hapus materi?', message: '...' })) { ...hapus... }
//   notify('Tersimpan', 'Materi baru sudah bisa dilihat siswa.');
import { Alert, Platform } from 'react-native';

// Mengembalikan Promise<boolean>: true jika pengguna menekan tombol konfirmasi.
export function confirmAction({ title, message, confirmLabel = 'Hapus', cancelLabel = 'Batal', destructive = true }) {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(message ? `${title}\n\n${message}` : title));
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancelLabel, style: 'cancel', onPress: () => resolve(false) },
        { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}

export function notify(title, message) {
  if (Platform.OS === 'web') window.alert(message ? `${title}\n\n${message}` : title);
  else Alert.alert(title, message);
}
