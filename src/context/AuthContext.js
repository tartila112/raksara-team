// Menyimpan sesi login dan profil (termasuk role siswa/guru/admin). Pemilik: PJ-1.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

// Hasil baca profil terakhir, beserta id pengguna pemiliknya.
const EMPTY_PROFILE = { userId: null, data: null, error: null };

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [profileState, setProfileState] = useState(EMPTY_PROFILE);
  // true selama layar Login/Daftar sedang memproses: RootNavigator tetap menampilkan AuthStack
  // walau sesi sudah ada, supaya layar tidak berpindah sebelum prosesnya selesai.
  const [holdAuthStack, setHoldAuthStack] = useState(false);
  // true tepat setelah login dari layar Login: RootNavigator membuka layar Login Berhasil dulu.
  // Tidak berlaku saat aplikasi dibuka dengan sesi tersimpan.
  const [justSignedIn, setJustSignedIn] = useState(false);

  useEffect(() => {
    if (!supabase) return undefined;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (__DEV__) console.log('[auth] event:', event, newSession?.user?.email ?? '(tanpa sesi)');
      setSession(newSession);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const userId = session?.user?.id;

  // Baca profil setiap kali pengguna yang login berganti. Saat keluar tidak perlu mengosongkan
  // apa pun: profil hanya dipakai bila userId-nya sama dengan pengguna yang sedang login.
  useEffect(() => {
    if (!supabase || !userId) return undefined;

    let active = true;
    supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) console.warn('[auth] gagal memuat profil:', error.message);
        else if (__DEV__) console.log('[auth] profil dimuat:', data?.role, data?.full_name);
        setProfileState({ userId, data: data ?? null, error: error ? error.message : null });
      });

    return () => {
      active = false;
    };
  }, [userId]);

  // Muat ulang profil dari database, mis. setelah pengguna mengubah data diri di layar Profil.
  const refreshProfile = useCallback(async () => {
    if (!supabase || !userId) return;
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (error) throw error;
    setProfileState({ userId, data, error: null });
  }, [userId]);

  const profileIsCurrent = Boolean(userId) && profileState.userId === userId;
  const profile = profileIsCurrent ? profileState.data : null;
  // true sejak sesi ada sampai profil pengguna itu selesai dibaca (berhasil atau gagal).
  const profileLoading = Boolean(supabase && userId) && !profileIsCurrent;

  const value = {
    session,
    profile,
    role: profile?.role ?? null, // 'siswa' | 'guru' | 'admin' | null
    loading: loading || profileLoading,
    initializing: loading, // hanya pengecekan sesi tersimpan saat aplikasi dibuka
    profileLoading,
    profileError: profileIsCurrent ? profileState.error : null,
    holdAuthStack,
    setHoldAuthStack,
    justSignedIn,
    setJustSignedIn,
    refreshProfile,
    signOut: async () => {
      setJustSignedIn(false);
      await supabase?.auth.signOut();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth harus dipakai di dalam <AuthProvider>');
  return context;
}