// Pembungkus layar: latar gradasi pastel, safe area, scroll, dan bergeser saat keyboard muncul.
// Pemilik: PJ-1.
// Isi bisa memakai <View style={{ flex: 1 }} /> sebagai pengisi untuk mendorong tombol ke bawah.
// edges: sisi safe area yang diberi jarak. Layar di dalam tab/berheader cukup ['bottom'] atau [].
// refreshControl: <RefreshControl /> untuk tarik-untuk-refresh.
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { gradients, spacing } from '../theme';

export default function Screen({ children, contentStyle, edges = ['top', 'bottom', 'left', 'right'], refreshControl }) {
  return (
    <LinearGradient colors={gradients.canvas} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={edges}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={[styles.content, contentStyle]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            refreshControl={refreshControl}
          >
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, padding: spacing.lg },
});