// Form pendaftaran bersama untuk Daftar Siswa & Daftar Guru. Pemilik: PJ-1.
// role: 'siswa' | 'guru'. NIS/NIP tidak ada di Figma tetapi wajib di skema (profiles_identity_check)
// dan dipakai untuk login, jadi ditambahkan sebagai input kedua.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppTextInput, Button, Illustration, Logo, Screen } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { signUp } from '../../services/auth';
import { colors, fontSize, spacing } from '../../theme';

const COPY = {
  siswa: {
    title: 'Daftar Akun Siswa',
    subtitle: 'Buat akun untuk mulai belajar dan bergabung dengan kelas.',
    idLabel: 'NIS',
  },
  guru: {
    title: 'Daftar Akun Guru',
    subtitle: 'Buat akun untuk mengelola kelas, materi, tugas, dan presensi siswa.',
    idLabel: 'NIP',
  },
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^(\+62|62|0)8\d{7,12}$/;

function validate(form, idLabel) {
  const errors = {};
  if (form.fullName.trim().length < 3) errors.fullName = 'Isi nama lengkap.';
  if (!/^\d{5,20}$/.test(form.identityNumber.trim())) errors.identityNumber = `${idLabel} berupa 5–20 digit angka.`;
  if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = 'Format email belum benar.';
  if (!PHONE_PATTERN.test(form.phone.replace(/[\s-]/g, ''))) errors.phone = 'Nomor HP belum benar, mis. 081234567890.';
  if (form.password.length < 6) errors.password = 'Password minimal 6 karakter.';
  if (form.confirmPassword !== form.password) errors.confirmPassword = 'Konfirmasi password tidak sama.';
  return errors;
}

export default function DaftarForm({ role, navigation }) {
  const copy = COPY[role];
  const { setHoldAuthStack } = useAuth();
  const [form, setForm] = useState({
    fullName: '',
    identityNumber: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const field = (name) => ({
    value: form[name],
    onChangeText: (text) => setForm((current) => ({ ...current, [name]: text })),
    error: errors[name],
  });

  async function handleSubmit() {
    const nextErrors = validate(form, copy.idLabel);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    // Supabase langsung membuat sesi setelah signUp; tahan AuthStack sampai akun dikeluarkan lagi.
    setHoldAuthStack(true);
    try {
      const { needsConfirmation } = await signUp({
        role,
        fullName: form.fullName,
        identityNumber: form.identityNumber,
        email: form.email,
        phone: form.phone.replace(/[\s-]/g, ''),
        password: form.password,
      });
      navigation.replace(ROUTES.PENDAFTARAN_BERHASIL, { role, needsConfirmation });
    } catch (error) {
      setErrors({ form: error.message });
    } finally {
      setSubmitting(false);
      setHoldAuthStack(false);
    }
  }

  return (
    <Screen>
      <Logo style={styles.logo} />
      <Text style={styles.title}>{copy.title}</Text>
      <Text style={styles.subtitle}>{copy.subtitle}</Text>
      <Illustration variant={role} height={170} style={styles.illustration} />

      <AppTextInput icon="person-outline" placeholder="Nama Lengkap" autoCapitalize="words" {...field('fullName')} />
      <AppTextInput icon="card-outline" placeholder={copy.idLabel} keyboardType="number-pad" {...field('identityNumber')} />
      <AppTextInput
        icon="mail-outline"
        placeholder="Email"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        {...field('email')}
      />
      <AppTextInput icon="call-outline" placeholder="Nomor HP" keyboardType="phone-pad" {...field('phone')} />
      <AppTextInput icon="lock-closed-outline" placeholder="Password" secure {...field('password')} />
      <AppTextInput icon="lock-closed-outline" placeholder="Konfirmasi Password" secure {...field('confirmPassword')} />

      {errors.form ? <Text style={styles.formError}>{errors.form}</Text> : null}

      <Button title="Daftar" onPress={handleSubmit} loading={submitting} />

      <View style={styles.footer}>
        <Text style={styles.small}>Sudah punya akun? </Text>
        <Pressable hitSlop={8} onPress={() => navigation.navigate(ROUTES.LOGIN, { role })}>
          <Text style={[styles.small, styles.bold]}>Masuk</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: { alignSelf: 'center', marginBottom: spacing.lg },
  title: { fontSize: fontSize.title, fontWeight: '700', color: colors.primaryDark, textAlign: 'center' },
  subtitle: {
    fontSize: fontSize.caption + 1,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
    marginHorizontal: spacing.lg,
    lineHeight: 19,
  },
  illustration: { marginVertical: spacing.lg },
  formError: { color: colors.danger, fontSize: fontSize.caption, textAlign: 'center', marginBottom: spacing.md },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.lg },
  small: { fontSize: fontSize.caption, color: colors.textMuted },
  bold: { fontWeight: '700', color: colors.text },
});
