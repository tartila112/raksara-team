// Pembungkus layar: safe area, scroll, dan bergeser saat keyboard muncul. Pemilik: PJ-4.
// Isi bisa memakai <View style={{ flex: 1 }} /> sebagai pengisi untuk mendorong tombol ke bawah.
// edges: sisi safe area yang diberi jarak. Layar di dalam tab/berheader cukup ['bottom'] atau [].
// refreshControl: <RefreshControl /> untuk tarik-untuk-refresh.
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '../theme';

export default function Screen({ children, contentStyle, edges = ['top', 'bottom', 'left', 'right'], refreshControl }) {
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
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
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { flexGrow: 1, padding: spacing.lg },
});
