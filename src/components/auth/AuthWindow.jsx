import { useState } from 'react';
import { motion } from 'motion/react';
import { Eye, EyeOff, KeyRound, Lock, User } from 'lucide-react';
import { RetroWindow } from '../ui/RetroWindow';
import { RetroButton } from '../ui/RetroButton';
import { useAuth } from '../../contexts/AuthContext';
import { showErrorAlert, showSuccessAlert } from '../../lib/swal';

export function AuthWindow() {
  const { signInWithUsername, signUpWithUsername, isConfigured } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === 'register';

  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    setConfirmPassword('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (isRegister && password !== confirmPassword) {
      showErrorAlert('Password Tidak Cocok', 'Konfirmasi password harus sama dengan password.');
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await signUpWithUsername(username, password);
        await showSuccessAlert(
          'Akun Siap!',
          `Selamat datang, @${username.trim().toLowerCase()}! Dompet Uang Saku & Uang Mobile Anda sudah dibuat dengan saldo awal Rp 0.`
        );
      } else {
        await signInWithUsername(username, password);
        await showSuccessAlert(
          'Login Berhasil',
          `Sesi aktif untuk @${username.trim().toLowerCase()}.`
        );
      }
    } catch (err) {
      showErrorAlert(isRegister ? 'Gagal Daftar' : 'Gagal Login', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-center px-4 py-8">
      {/* Header Brand */}
      <div className="mb-5 text-center space-y-1.5">
        <h1 className="text-2xl font-bold text-[#F2EEE3] tracking-tight">
          Catat <span className="text-[#FF9500]">tu!</span>
        </h1>
        <p className="text-xs text-[#8FA39B]">
          Dompet Saku &amp; Mobile mu!
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
      >
        <RetroWindow
          title={isRegister ? 'Register' : 'Login'}
          icon={KeyRound}
          uppercaseTitle={false}
          stacked
        >
          {!isConfigured && (
            <div className="mb-4 p-2.5 bg-[#0F2A24] border border-[#F28B82] text-[#F28B82] text-[11px] rounded-[2px]">
              File <code>.env</code> belum diisi dengan <code>VITE_SUPABASE_URL</code> dan{' '}
              <code>VITE_SUPABASE_ANON_KEY</code>.
            </div>
          )}

          {/* Switch Tab Login / Register */}
          <div className="grid grid-cols-2 gap-2 mb-4 p-1 bg-[#0F2A24] border border-[#8FA39B]/70 rounded-[2px]">
            <button
              type="button"
              onClick={() => handleModeSwitch('login')}
              className={`py-2 text-xs font-bold uppercase tracking-wider rounded-[2px] transition-colors cursor-pointer ${
                !isRegister
                  ? 'bg-[#D8C28A] text-[#0F2A24]'
                  : 'text-[#8FA39B] hover:text-[#F2EEE3]'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('register')}
              className={`py-2 text-xs font-bold uppercase tracking-wider rounded-[2px] transition-colors cursor-pointer ${
                isRegister
                  ? 'bg-[#D8C28A] text-[#0F2A24]'
                  : 'text-[#8FA39B] hover:text-[#F2EEE3]'
              }`}
            >
              Daftar Baru
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Username */}
            <div>
              <label
                htmlFor="auth-username"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#D8C28A] mb-1.5"
              >
                Username
              </label>
              <div className="relative flex items-center">
                <User className="w-4 h-4 text-[#8FA39B] absolute left-3 pointer-events-none" />
                <input
                  id="auth-username"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Username"
                  required
                  className="w-full pl-9 pr-3 py-2.5 bg-[#0F2A24] text-[#F2EEE3] placeholder:text-[#8FA39B]/50 text-xs border-[1.5px] border-[#8FA39B] rounded-[2px] focus:outline-none focus:border-[#D8C28A]"
                />
              </div>
              {isRegister && (
                <p className="mt-1 text-[10px] text-[#8FA39B]">
                  3–24 karakter: huruf, angka, titik (.), garis bawah (_), atau strip (-).
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="auth-password"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#D8C28A] mb-1.5"
              >
                Password
              </label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-[#8FA39B] absolute left-3 pointer-events-none" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isRegister ? 'Minimal 6 karakter' : 'Password'}
                  required
                  className="w-full pl-9 pr-10 py-2.5 bg-[#0F2A24] text-[#F2EEE3] placeholder:text-[#8FA39B]/50 text-xs border-[1.5px] border-[#8FA39B] rounded-[2px] focus:outline-none focus:border-[#D8C28A]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  className="absolute right-2.5 p-1 text-[#8FA39B] hover:text-[#D8C28A] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Konfirmasi Password (mode Register) */}
            {isRegister && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#D8C28A] mb-1.5"
                >
                  Konfirmasi Password
                </label>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-[#8FA39B] absolute left-3 pointer-events-none" />
                  <input
                    id="auth-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi password"
                    required
                    className="w-full pl-9 pr-3 py-2.5 bg-[#0F2A24] text-[#F2EEE3] placeholder:text-[#8FA39B]/50 text-xs border-[1.5px] border-[#8FA39B] rounded-[2px] focus:outline-none focus:border-[#D8C28A]"
                  />
                </div>
              </div>
            )}

            <RetroButton
              type="submit"
              variant="primary"
              disabled={submitting || !isConfigured}
              className="w-full mt-2"
            >
              {submitting
                ? 'MEMPROSES...'
                : isRegister
                  ? 'Buat Akun & Masuk'
                  : 'Masuk ke Catat tu!'}
            </RetroButton>
          </form>
        </RetroWindow>
      </motion.div>
    </div>
  );
}
