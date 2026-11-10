// Form pendaftaran bersama untuk Daftar Siswa & Daftar Guru. Pemilik: PJ-1.
// role: 'siswa' | 'guru'. NIS/NIP tidak ada di Figma tetapi wajib di skema (profiles_identity_check)
// dan dipakai untuk login, jadi ditambahkan sebagai input kedua.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppTextInput, Button, Card, Illustration, InfoBox, Screen, StepHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../navigation/routes';
import { signUp } from '../../services/auth';
import { colors, fonts, fontSize, radius, spacing } from '../../theme';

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

function SectionTitle({ icon, children }) {
  return (
    <View style={styles.sectionRow}>
      <View style={styles.sectionIcon}>
        <Ionicons name={icon} size={14} color={colors.primary} />
      </View>
      <Text style={styles.sectionTitle}>{children}</Text>
    </View>
  );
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
      <StepHeader />
      <Illustration variant={role} height={140} />

      <Text style={styles.title}>{copy.title}</Text>
      <Text style={styles.subtitle}>{copy.subtitle}</Text>

      <Card>
        <SectionTitle icon="person">Data diri</SectionTitle>
        <AppTextInput
          label="Nama lengkap"
          icon="person-outline"
          placeholder="Nama sesuai data sekolah"
          autoCapitalize="words"
          {...field('fullName')}
        />
        <AppTextInput
          label={copy.idLabel}
          icon="card-outline"
          placeholder={`Nomor ${copy.idLabel}`}
          keyboardType="number-pad"
          hint="Dipakai untuk masuk selain email."
          {...field('identityNumber')}
        />
        <AppTextInput
          label="Email"
          icon="mail-outline"
          placeholder="nama@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          {...field('email')}
        />
        <AppTextInput
          label="Nomor HP"
          icon="call-outline"
          placeholder="081234567890"
          keyboardType="phone-pad"
          {...field('phone')}
        />
      </Card>

      <Card>
        <SectionTitle icon="shield-checkmark">Keamanan akun</SectionTitle>
        <AppTextInput
          label="Password"
          icon="lock-closed-outline"
          placeholder="Minimal 6 karakter"
          secure
          {...field('password')}
        />
        <AppTextInput
          label="Konfirmasi password"
          icon="lock-closed-outline"
          placeholder="Ketik ulang password"
          secure
          {...field('confirmPassword')}
          onSubmitEditing={handleSubmit}
        />
      </Card>

      {errors.form ? <InfoBox tone="rose" message={errors.form} style={styles.formError} /> : null}

      <Button title="Buat Akun" icon="arrow-forward" onPress={handleSubmit} loading={submitting} />

      <View style={styles.footer}>
        <Text style={styles.footerText}>Sudah punya akun? </Text>
        <Pressable hitSlop={8} onPress={() => navigation.navigate(ROUTES.LOGIN, { role })}>
          <Text style={styles.footerLink}>Masuk</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: fonts.black,
    fontSize: fontSize.heading,
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
    marginHorizontal: spacing.md,
  },

  sectionRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  sectionIcon: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  sectionTitle: { fontFamily: fonts.extrabold, fontSize: fontSize.body + 1, color: colors.text },

  formError: { marginBottom: spacing.md },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.lg, marginBottom: spacing.sm },
  footerText: { fontFamily: fonts.regular, fontSize: fontSize.caption + 1, color: colors.textMuted },
  footerLink: { fontFamily: fonts.extrabold, fontSize: fontSize.caption + 1, color: colors.primaryDark },
});