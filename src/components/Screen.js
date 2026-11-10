// Pembungkus layar: latar gradasi pastel, safe area, scroll, dan menyesuaikan diri saat keyboard muncul.
// Pemilik: PJ-1.
// Isi bisa memakai <View style={{ flex: 1 }} /> sebagai pengisi untuk mendorong tombol ke bawah.
// edges: sisi safe area yang diberi jarak. Layar di dalam tab/berheader cukup ['bottom'] atau [].
// refreshControl: <RefreshControl /> untuk tarik-untuk-refresh.
// footer: isi bilah bawah yang selalu terlihat (tidak ikut tergulir), mis. tombol Simpan.
//
// Catatan keyboard: sengaja TIDAK memakai KeyboardAvoidingView. Di layar yang punya header,
// KeyboardAvoidingView membuat isi melompat ke atas setiap kali input disentuh.
// iOS: automaticallyAdjustKeyboardInsets menggeser isi tepat sejauh keyboard.
// Android: jendela otomatis mengecil saat keyboard muncul (bawaan Expo).
import { ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { gradients, spacing } from '../theme';

export default function Screen({
  children,
  contentStyle,
  edges = ['top', 'bottom', 'left', 'right'],
  refreshControl,
  footer,
}) {
  return (
    <LinearGradient colors={gradients.canvas} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={edges}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.content, contentStyle]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}
          refreshControl={refreshControl}
        >
          {children}
        </ScrollView>
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, padding: spacing.lg },
  // Tanpa latar sendiri, supaya menyatu dengan gradasi layar (tidak ada garis batas).
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.sm + 2 },
});