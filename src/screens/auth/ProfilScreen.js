// Profil — lihat & ubah data diri (nama, nomor HP, kelas sekolah) dan keluar dari akun.
// Pemilik: PJ-1 (Annisa). Dipakai siswa, guru, dan Pengelola Materi.
import { useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { AppTextInput, Button, Card, InfoBox, initials, Screen, SectionHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { PHONE_PATTERN, updateMyProfile } from '../../services/profil';
import { colors, fonts, fontSize, gradients, radius, shadow, spacing } from '../../theme';

const ROLE_LABEL = { siswa: 'Siswa', guru: 'Guru', admin: 'Pengelola Materi' };

function formFromProfile(profile) {
  return {
    fullName: profile?.full_name ?? '',
    phone: profile?.phone ?? '',
    className: profile?.class_name ?? '',
  };
}

function InfoRow({ icon, label, value, last }) {
  return (
    <View style={[styles.infoRow, !last && styles.infoRowBorder]}>
      <View style={styles.infoIcon}>
        <Ionicons name={icon} size={16} color={colors.primary} />
      </View>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={1}>
        {value || '-'}
      </Text>
    </View>
  );
}

export default function ProfilScreen() {
  const { session, profile, role, signOut, refreshProfile } = useAuth();
  const isSiswa = role === 'siswa';
  const isAdmin = role === 'admin';

  // draft = isian yang sedang diubah. null = belum diubah, jadi form mengikuti data profil terbaru.
  const [draft, setDraft] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  const original = formFromProfile(profile);
  const form = draft ?? original;
  const isDirty =
    form.fullName !== original.fullName || form.phone !== original.phone || form.className !== original.className;

  function updateField(field, value) {
    setDraft((current) => ({ ...(current ?? original), [field]: value }));
    setNotice(null);
  }

  async function handleSave() {
    const nextErrors = {};
    if (!form.fullName.trim()) nextErrors.fullName = 'Nama tidak boleh kosong.';
    const phone = form.phone.replace(/[\s-]/g, '');
    if (phone && !PHONE_PATTERN.test(phone)) nextErrors.phone = 'Nomor HP belum benar, mis. 081234567890.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {
      await updateMyProfile({
        fullName: form.fullName,
        phone,
        className: isSiswa ? form.className : undefined,
      });
      await refreshProfile();
      setDraft(null);
      setNotice('Data diri tersimpan.');
    } catch (e) {
      setErrors({ form: e.message });
    } finally {
      setSaving(false);
    }
  }

  function handleSignOut() {
    // Alert.alert tidak berfungsi di web (react-native-web), jadi di browser pakai window.confirm.
    if (Platform.OS === 'web') {
      if (window.confirm('Keluar dari akun?\n\nKamu perlu login lagi untuk membuka RAKSARA.')) signOut();
      return;
    }
    Alert.alert('Keluar dari akun?', 'Kamu perlu login lagi untuk membuka RAKSARA.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: signOut },
    ]);
  }

  const identityLabel = isSiswa ? 'NIS' : 'NIP';
  const identityValue = isSiswa ? profile?.nis : profile?.nip;

  return (
    <Screen edges={['bottom']}>
      <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View style={[styles.circle, styles.circleBig]} />
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials(profile?.full_name)}</Text>
        </View>
        <Text style={styles.name} numberOfLines={2}>
          {profile?.full_name ?? '-'}
        </Text>
        <View style={styles.rolePill}>
          <Ionicons name={isSiswa ? 'school' : isAdmin ? 'library' : 'easel'} size={12} color={colors.white} />
          <Text style={styles.roleText}>{ROLE_LABEL[role] ?? 'Pengguna'}</Text>
        </View>
      </LinearGradient>

      <Card style={styles.infoCard}>
        {isAdmin ? null : <InfoRow icon="card-outline" label={identityLabel} value={identityValue} />}
        <InfoRow icon="mail-outline" label="Email" value={session?.user?.email} last />
      </Card>

      <SectionHeader title="Data diri" style={styles.section} />
      <Card>
        <AppTextInput
          label="Nama lengkap"
          icon="person-outline"
          value={form.fullName}
          onChangeText={(value) => updateField('fullName', value)}
          error={errors.fullName}
        />
        <AppTextInput
          label="Nomor HP"
          icon="call-outline"
          placeholder="081234567890"
          value={form.phone}
          onChangeText={(value) => updateField('phone', value)}
          keyboardType="phone-pad"
          error={errors.phone}
        />
        {isSiswa ? (
          <AppTextInput
            label="Kelas di sekolah"
            icon="school-outline"
            placeholder="Contoh: XI RPL 1"
            value={form.className}
            onChangeText={(value) => updateField('className', value)}
            hint="Kelas sekolahmu, bukan kelas di aplikasi."
          />
        ) : null}

        <Button title="Simpan Perubahan" icon="checkmark" onPress={handleSave} loading={saving} disabled={!isDirty} />
      </Card>

      {notice ? <InfoBox tone="mint" title="Tersimpan" message={notice} style={styles.gap} /> : null}
      {errors.form ? <InfoBox tone="rose" message={errors.form} style={styles.gap} /> : null}

      <Pressable
        onPress={handleSignOut}
        style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
        accessibilityRole="button"
      >
        <Ionicons name="log-out-outline" size={18} color={colors.danger} />
        <Text style={styles.signOutText}>Keluar dari Akun</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginBottom: spacing.md },
  section: { marginTop: spacing.sm },
  pressed: { opacity: 0.75 },

  hero: {
    alignItems: 'center',
    borderRadius: radius.xl,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
    overflow: 'hidden',
    ...shadow.strong,
  },
  circle: { position: 'absolute', borderRadius: radius.pill, backgroundColor: '#FFFFFF' },
  circleBig: { width: 180, height: 180, right: -60, top: -70, opacity: 0.14 },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  avatarText: { fontFamily: fonts.black, fontSize: fontSize.heading, color: colors.primary },
  name: { fontFamily: fonts.black, fontSize: fontSize.title + 1, color: colors.white, marginTop: spacing.sm, textAlign: 'center' },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: spacing.xs + 2,
    paddingHorizontal: spacing.md - 4,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  roleText: { fontFamily: fonts.extrabold, fontSize: fontSize.caption, color: colors.white },

  infoCard: { paddingVertical: spacing.xs },
  infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm + 2 },
  infoRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  infoIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm + 2,
  },
  infoLabel: { fontFamily: fonts.semibold, fontSize: fontSize.body, color: colors.textMuted },
  infoValue: { flex: 1, textAlign: 'right', marginLeft: spacing.md, fontFamily: fonts.bold, fontSize: fontSize.body, color: colors.text },

  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: 52,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.roseBorder,
    backgroundColor: colors.rose,
    marginTop: spacing.sm,
  },
  signOutText: { fontFamily: fonts.extrabold, fontSize: fontSize.body + 1, color: colors.danger },
});