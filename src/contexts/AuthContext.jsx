import { createContext, useContext, useEffect, useState } from 'react';
import {
  extractUsername,
  isSupabaseConfigured,
  mapAuthErrorMessage,
  normalizeUsername,
  supabase,
  usernameToInternalEmail,
  validateUsername,
} from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (isMounted) {
          setSession(data?.session ?? null);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (isMounted) {
        setSession(nextSession);
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signInWithUsername = async (rawUsername, password) => {
    if (!supabase) {
      throw new Error('Konfigurasi Supabase (.env) belum lengkap.');
    }

    const validationError = validateUsername(rawUsername);
    if (validationError) {
      throw new Error(validationError);
    }

    if (!password) {
      throw new Error('Password wajib diisi.');
    }

    const email = usernameToInternalEmail(rawUsername);
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      throw new Error(mapAuthErrorMessage(error));
    }

    return data;
  };

  const signUpWithUsername = async (rawUsername, password) => {
    if (!supabase) {
      throw new Error('Konfigurasi Supabase (.env) belum lengkap.');
    }

    const validationError = validateUsername(rawUsername);
    if (validationError) {
      throw new Error(validationError);
    }

    if (!password || password.length < 6) {
      throw new Error('Password minimal 6 karakter.');
    }

    const normalized = normalizeUsername(rawUsername);
    const email = usernameToInternalEmail(normalized);

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username: normalized,
        },
      },
    });

    if (error) {
      throw new Error(mapAuthErrorMessage(error));
    }

    // Jika Confirm email masih menyala di Supabase, session akan null saat signUp
    if (data?.user && !data?.session) {
      throw new Error(
        'Akun dibuat tetapi belum langsung aktif. Pastikan toggle "Confirm email" di Supabase Authentication sudah dimatikan (OFF).'
      );
    }

    return data;
  };

  const signOut = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(mapAuthErrorMessage(error));
    }
  };

  const user = session?.user ?? null;
  const username = extractUsername(user);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        username,
        loading,
        isConfigured: isSupabaseConfigured,
        signInWithUsername,
        signUpWithUsername,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return ctx;
}
