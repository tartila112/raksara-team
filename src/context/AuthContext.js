// Menyimpan sesi login dan profil (termasuk role siswa/guru). Pemilik: PJ-1.
import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  // Hanya untuk pengembangan: melihat tampilan siswa/guru tanpa login.
  const [previewRole, setPreviewRole] = useState(null);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !session) {
      setProfile(null);
      return;
    }

    supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .single()
      .then(({ data, error }) => {
        if (error) console.warn('[auth] gagal memuat profil:', error.message);
        setProfile(data ?? null);
      });
  }, [session]);

  const value = {
    session,
    profile,
    role: profile?.role ?? previewRole, // 'siswa' | 'guru' | null
    loading,
    isPreview: !session && Boolean(previewRole),
    startPreview: __DEV__ ? setPreviewRole : () => {},
    signOut: async () => {
      setPreviewRole(null);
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
