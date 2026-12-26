import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;

const USERNAME_REGEX = /^[a-z0-9._-]{3,24}$/;
const INTERNAL_EMAIL_DOMAIN = 'users.catattu.app';

/**
 * Validasi dan normalisasi username sebelum dipetakan ke akun Supabase Auth.
 */
export function normalizeUsername(rawUsername) {
  return String(rawUsername || '').trim().toLowerCase();
}

export function validateUsername(rawUsername) {
  const normalized = normalizeUsername(rawUsername);
  if (!normalized) {
    return 'Username wajib diisi.';
  }
  if (!USERNAME_REGEX.test(normalized)) {
    return 'Username harus 3-24 karakter dan hanya boleh huruf, angka, titik (.), garis bawah (_), atau strip (-).';
  }
  return null;
}

/**
 * Memetakan username menjadi identifier internal untuk Supabase Auth
 * sehingga user cukup memasukkan username & password tanpa email.
 */
export function usernameToInternalEmail(rawUsername) {
  const normalized = normalizeUsername(rawUsername);
  return `${normalized}@${INTERNAL_EMAIL_DOMAIN}`;
}

export function extractUsername(user) {
  if (!user) return '';
  if (user.user_metadata?.username) {
    return user.user_metadata.username;
  }
  if (user.email) {
    return user.email.split('@')[0];
  }
  return 'user';
}

export function mapAuthErrorMessage(error) {
  const msg = String(error?.message || '').toLowerCase();

  if (msg.includes('invalid login credentials')) {
    return 'Username atau password salah.';
  }
  if (msg.includes('user already registered') || msg.includes('already been registered')) {
    return 'Username sudah terdaftar. Silakan masuk atau pilih username lain.';
  }
  if (msg.includes('password should be at least')) {
    return 'Password minimal harus 6 karakter.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Akun belum terkonfirmasi. Pastikan opsi "Confirm email" sudah dimatikan di Supabase Auth.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
  }
  return error?.message || 'Terjadi kesalahan pada proses autentikasi.';
}
