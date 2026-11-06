// Profil — lihat & ubah data diri (nama, nomor HP, kelas sekolah) dan keluar dari akun.
// Pemilik: PJ-1 (Annisa). Dipakai siswa dan guru.
// NIS/NIP, peran, dan email tidak bisa diubah dari aplikasi.
import { useEffect, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppTextInput, Button, InfoBox } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { PHONE_PATTERN, updateMyProfile } from '../../services/profil';
import { colors, fontSize, radius, spacing } from '../../theme';

function initials(name) {
  return (name ?? '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}

function formFromProfile(profile) {
  return {
    fullName: profile?.full_name ?? '',
    phone: profile?.phone ?? '',
    className: profile?.class_name ?? '',
  };
}

export default function ProfilScreen() {
  const { session, profile, role, isPreview, signOut, refreshProfile } = useAuth();
  const isSiswa = role === 'siswa';

  const [form, setForm] = useState(() => formFromProfile(profile));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  // Isi ulang form saat profil di AuthContext berubah (mis. selesai dimuat atau setelah disimpan).
  useEffect(() => {
    setForm(formFromProfile(profile));
  }, [profile]);

  const original = formFromProfile(profile);
  const isDirty =
    form.fullName !== original.fullName || form.phone !== original.phone || form.className !== original.className;

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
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
      setNotice('Data diri tersimpan.');
    } catch (e) {
      setErrors({ form: e.message });
    } finally {
      setSaving(false);
    }
  }

  function handleSignOut() {
    if (isPreview) {
      signOut();
      return;
    }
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

  // Mode pratinjau (tanpa login): tidak ada data profil untuk diubah.
  if (isPreview) {
    return (
      <View style={styles.content}>
        <Text style={styles.title}>Profil</Text>
        <InfoBox
          tone="cream"
          title="Mode pratinjau"
          message={`Kamu sedang melihat tampilan ${role} tanpa login. Data profil tidak tersedia.`}
          style={styles.gapLarge}
        />
        <Button title="Keluar dari pratinjau" variant="outline" onPress={handleSignOut} />
      </View>
    );
  }

  const isAdmin = role === 'admin';
  const identityLabel = isSiswa ? 'NIS' : 'NIP';
  const identityValue = isSiswa ? profile?.nis : profile?.nip;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials(profile?.full_name)}</Text>
        </View>
        <View style={styles.headerText}>
          <Text style={styles.name} numberOfLines={2}>
            {profile?.full_name ?? '-'}
          </Text>
          <View style={[styles.roleBadge, isSiswa ? styles.roleSiswa : isAdmin ? styles.roleAdmin : styles.roleGuru]}>
            <Text style={styles.roleText}>{isSiswa ? 'Siswa' : isAdmin ? 'Pengelola Materi' : 'Guru'}</Text>
          </View>
        </View>
      </View>

      <View style={styles.readOnly}>
        {isAdmin ? null : (
          <View style={styles.readOnlyRow}>
            <Text style={styles.readOnlyLabel}>{identityLabel}</Text>
            <Text style={styles.readOnlyValue}>{identityValue ?? '-'}</Text>
          </View>
        )}
        <View style={styles.readOnlyRow}>
          <Text style={styles.readOnlyLabel}>Email</Text>
          <Text style={styles.readOnlyValue} numberOfLines={1}>
            {session?.user?.email ?? '-'}
          </Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Data diri</Text>
      <AppTextInput
        label="Nama lengkap"
        value={form.fullName}
        onChangeText={(value) => updateField('fullName', value)}
        error={errors.fullName}
      />
      <AppTextInput
        label="Nomor HP"
        placeholder="081234567890"
        value={form.phone}
        onChangeText={(value) => updateField('phone', value)}
        keyboardType="phone-pad"
        error={errors.phone}
      />
      {isSiswa ? (
        <AppTextInput
          label="Kelas di sekolah"
          placeholder="Contoh: XI RPL 1"
          value={form.className}
          onChangeText={(value) => updateField('className', value)}
          hint="Kelas sekolahmu, bukan kelas di aplikasi."
        />
      ) : null}

      {notice ? <InfoBox tone="mint" title="Tersimpan" message={notice} style={styles.gap} /> : null}
      {errors.form ? <Text style={styles.formError}>{errors.form}</Text> : null}

      <Button
        title="Simpan Perubahan"
        onPress={handleSave}
        loading={saving}
        disabled={!isDirty}
        style={styles.gap}
      />
      <Button title="Keluar dari Akun" variant="outline" onPress={handleSignOut} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: spacing.lg, backgroundColor: colors.background },
  title: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text, marginBottom: spacing.lg },
  gap: { marginBottom: spacing.sm },
  gapLarge: { marginBottom: spacing.lg },

  header: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    backgroundColor: colors.lavender,
  },
  avatarText: { fontSize: fontSize.title, fontWeight: '700', color: colors.primaryDark },
  headerText: { flex: 1 },
  name: { fontSize: fontSize.title, fontWeight: '700', color: colors.text },
  roleBadge: {
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
    paddingVertical: 2,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  roleSiswa: { backgroundColor: colors.mint, borderColor: colors.mintBorder },
  roleGuru: { backgroundColor: colors.cream, borderColor: colors.creamBorder },
  roleAdmin: { backgroundColor: colors.lavender, borderColor: colors.lavenderBorder },
  roleText: { fontSize: fontSize.caption, fontWeight: '700', color: colors.text },

  readOnly: { borderRadius: radius.md, backgroundColor: colors.surface, padding: spacing.md, marginBottom: spacing.lg },
  readOnlyRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs },
  readOnlyLabel: { fontSize: fontSize.body, color: colors.textMuted },
  readOnlyValue: { flexShrink: 1, marginLeft: spacing.md, fontSize: fontSize.body, fontWeight: '600', color: colors.text },

  sectionTitle: { fontSize: fontSize.subtitle, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  formError: { color: colors.danger, fontSize: fontSize.caption, textAlign: 'center', marginBottom: spacing.md },
});