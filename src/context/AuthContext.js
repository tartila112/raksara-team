// Menyimpan sesi login dan profil (termasuk role siswa/guru). Pemilik: PJ-1.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  // Id pengguna yang profilnya sudah selesai dibaca (berhasil atau gagal).
  const [profileFor, setProfileFor] = useState(null);
  const [profileError, setProfileError] = useState(null);
  // Hanya untuk pengembangan: melihat tampilan siswa/guru tanpa login.
  const [previewRole, setPreviewRole] = useState(null);
  // true selama layar Login/Daftar sedang memproses: RootNavigator tetap menampilkan AuthStack
  // walau sesi sudah ada, supaya layar tidak berpindah sebelum prosesnya selesai.
  const [holdAuthStack, setHoldAuthStack] = useState(false);
  // true tepat setelah login dari layar Login: RootNavigator membuka layar Login Berhasil dulu.
  // Tidak berlaku saat aplikasi dibuka dengan sesi tersimpan.
  const [justSignedIn, setJustSignedIn] = useState(false);

  useEffect(() => {
    if (!supabase) return;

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

  useEffect(() => {
    if (!supabase || !userId) {
      setProfile(null);
      setProfileError(null);
      setProfileFor(null);
      return;
    }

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
        setProfile(data ?? null);
        setProfileError(error ? error.message : null);
        setProfileFor(userId);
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
    setProfile(data);
  }, [userId]);

  // Dihitung, bukan disimpan: true sejak sesi ada sampai profil pengguna itu selesai dibaca,
  // tanpa jeda satu render seperti flag yang di-set di dalam effect.
  const profileLoading = Boolean(supabase && userId) && profileFor !== userId;

  const value = {
    session,
    profile,
    role: profile?.role ?? previewRole, // 'siswa' | 'guru' | null
    loading: loading || profileLoading,
    initializing: loading, // hanya pengecekan sesi tersimpan saat aplikasi dibuka
    profileLoading,
    profileError,
    isPreview: !session && Boolean(previewRole),
    startPreview: __DEV__ ? setPreviewRole : () => {},
    holdAuthStack,
    setHoldAuthStack,
    justSignedIn,
    setJustSignedIn,
    refreshProfile,
    signOut: async () => {
      setPreviewRole(null);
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