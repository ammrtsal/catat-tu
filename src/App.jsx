import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Eye, EyeOff, LogOut, RefreshCw, Terminal } from 'lucide-react';
import { MobileShell } from './components/layout/MobileShell';
import { BottomNav, NAV_TABS } from './components/layout/BottomNav';
import { RetroWindow } from './components/ui/RetroWindow';
import { RetroMoneyIcon } from './components/ui/RetroMoneyIcon';
import { AuthWindow } from './components/auth/AuthWindow';
import { TransactionModal } from './components/transactions/TransactionModal';
import { HomePage } from './pages/HomePage';
import { WalletPage } from './pages/WalletPage';
import { HistoryPage } from './pages/HistoryPage';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { FinanceProvider, useFinance } from './contexts/FinanceContext';
import { useLenisScroll } from './hooks/useLenisScroll';
import { formatRupiah } from './lib/format';
import { showErrorAlert, showSuccessAlert, showWarningConfirm } from './lib/swal';

function getTabFromPath(pathname) {
  const match = NAV_TABS.find((t) => t.path === pathname);
  return match ? match.id : 'home';
}

function MainApp() {
  const { username, signOut } = useAuth();
  const { walletsById, loading, error, refreshData, deleteTransaction } = useFinance();

  const [activeTab, setActiveTab] = useState(() =>
    getTabFromPath(window.location.pathname)
  );
  const [privacyMode, setPrivacyMode] = useState(() => {
    try {
      return localStorage.getItem('catat_tu_privacy') === 'true';
    } catch {
      return false;
    }
  });

  const [modalState, setModalState] = useState({
    isOpen: false,
    walletType: 'cash',
    actionDirection: 'in',
    editingTransaction: null,
  });

  const { scrollToTop } = useLenisScroll({ paused: modalState.isOpen });

  useEffect(() => {
    const handlePopState = () => {
      setActiveTab(getTabFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleNavigateTab = (tabId) => {
    const target = NAV_TABS.find((t) => t.id === tabId) || NAV_TABS[0];
    setActiveTab(target.id);
    if (window.location.pathname !== target.path) {
      window.history.pushState({}, '', target.path);
    }
    scrollToTop();
  };

  const handleTogglePrivacy = () => {
    setPrivacyMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('catat_tu_privacy', String(next));
      } catch {
        // Abaikan jika storage dibatasi
      }
      return next;
    });
  };

  const openCreateModal = (walletType, actionDirection) => {
    setModalState({
      isOpen: true,
      walletType,
      actionDirection,
      editingTransaction: null,
    });
  };

  const openEditModal = (tx) => {
    setModalState({
      isOpen: true,
      walletType: walletsById[tx.wallet_id]?.type || 'cash',
      actionDirection: tx.type === 'income' ? 'in' : 'out',
      editingTransaction: tx,
    });
  };

  const closeModal = () => {
    setModalState((prev) => ({ ...prev, isOpen: false, editingTransaction: null }));
  };

  const handleDeleteTransaction = async (tx) => {
    const confirmed = await showWarningConfirm({
      title: 'Hapus Transaksi?',
      text: `Transaksi sebesar ${formatRupiah(
        tx.amount
      )} akan dihapus permanen dan saldo dihitung ulang.`,
      confirmText: 'Ya, Hapus',
      cancelText: 'Batal',
    });

    if (!confirmed) return;

    try {
      await deleteTransaction(tx.id);
      await showSuccessAlert('Dihapus', 'Transaksi dihapus dan saldo disinkronkan.');
    } catch (err) {
      showErrorAlert('Gagal Hapus', err.message);
    }
  };

  const handleLogout = async () => {
    const confirmed = await showWarningConfirm({
      title: 'Keluar dari Sesi?',
      text: `Anda akan keluar dari akun @${username}.`,
      confirmText: 'Keluar',
      cancelText: 'Batal',
    });

    if (!confirmed) return;

    try {
      await signOut();
    } catch (err) {
      showErrorAlert('Gagal Keluar', err.message);
    }
  };

  return (
    <MobileShell>
      {/* Top Bar Retro OS */}
      <header className="sticky top-0 z-20 bg-[#0F2A24]/95 backdrop-blur-xs px-4 py-3 flex items-center justify-between border-b-[1.5px] border-[#8FA39B]/40">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 shrink-0 flex items-center justify-center bg-[#173B32] border-[1.5px] border-[#8FA39B] rounded-[2px] retro-shadow-sm">
            <RetroMoneyIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-bold tracking-wider text-[#F2EEE3] block leading-none">
              Catat <span className="text-[#FF9500]">tu!</span>
            </span>
            <span className="text-[10px] text-[#8FA39B] block truncate mt-0.5">
              @{username}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleTogglePrivacy}
            aria-label={privacyMode ? 'Tampilkan nominal' : 'Sembunyikan nominal'}
            title="Mode Privasi"
            className={`p-1.5 border rounded-[2px] cursor-pointer transition-colors ${
              privacyMode
                ? 'bg-[#D8C28A] text-[#0F2A24] border-[#081814]'
                : 'bg-[#173B32] text-[#8FA39B] border-[#8FA39B]/70 hover:text-[#F2EEE3]'
            }`}
          >
            {privacyMode ? (
              <EyeOff className="w-3.5 h-3.5" />
            ) : (
              <Eye className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={refreshData}
            aria-label="Segarkan data"
            title="Segarkan Data"
            className="p-1.5 bg-[#173B32] border border-[#8FA39B]/70 text-[#D8C28A] hover:border-[#D8C28A] rounded-[2px] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleLogout}
            aria-label="Keluar"
            title="Keluar Akun"
            className="p-1.5 bg-[#173B32] border border-[#8FA39B]/70 text-[#F2EEE3] hover:border-[#F28B82] hover:text-[#F28B82] rounded-[2px] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Konten Halaman Aktif + Transisi Tab Motion */}
      <main className="flex-1 p-4 pb-6">
        {error && (
          <div className="mb-4 p-3 bg-[#173B32] border-[1.5px] border-[#F28B82] text-[#F28B82] text-xs rounded-[2px] retro-shadow-sm space-y-2">
            <p className="font-bold">Gagal memuat data dari Supabase:</p>
            <p className="text-[11px] text-[#F2EEE3] break-words">{error}</p>
            <button
              type="button"
              onClick={refreshData}
              className="px-2.5 py-1 bg-[#D8C28A] text-[#0F2A24] font-bold text-[11px] rounded-[2px] cursor-pointer"
            >
              Muat Ulang Data
            </button>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
          >
            {activeTab === 'home' && (
              <HomePage
                privacyMode={privacyMode}
                onTogglePrivacy={handleTogglePrivacy}
                onNavigateTab={handleNavigateTab}
                onEditTransaction={openEditModal}
                onDeleteTransaction={handleDeleteTransaction}
              />
            )}

            {activeTab === 'saku' && (
              <WalletPage
                walletType="cash"
                privacyMode={privacyMode}
                onOpenModal={openCreateModal}
                onEditTransaction={openEditModal}
                onDeleteTransaction={handleDeleteTransaction}
              />
            )}

            {activeTab === 'mobile' && (
              <WalletPage
                walletType="mobile"
                privacyMode={privacyMode}
                onOpenModal={openCreateModal}
                onEditTransaction={openEditModal}
                onDeleteTransaction={handleDeleteTransaction}
              />
            )}

            {activeTab === 'riwayat' && (
              <HistoryPage
                privacyMode={privacyMode}
                onEditTransaction={openEditModal}
                onDeleteTransaction={handleDeleteTransaction}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Navigation Taskbar */}
      <BottomNav activeTab={activeTab} onChangeTab={handleNavigateTab} />

      {/* Modal Input / Edit Transaksi */}
      <TransactionModal
        isOpen={modalState.isOpen}
        onClose={closeModal}
        walletType={modalState.walletType}
        actionDirection={modalState.actionDirection}
        editingTransaction={modalState.editingTransaction}
      />
    </MobileShell>
  );
}

function AppContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <MobileShell>
        <div className="flex-1 flex items-center justify-center p-4">
          <RetroWindow title="Memuat" icon={Terminal} className="w-full">
            <div className="py-4 text-center space-y-2">
              <p className="text-xs font-bold text-[#D8C28A] tracking-widest animate-pulse">
                MEMUAT SESI CATAT TU!...
              </p>
              <p className="text-[11px] text-[#8FA39B]">
                Memeriksa autentikasi Supabase
              </p>
            </div>
          </RetroWindow>
        </div>
      </MobileShell>
    );
  }

  if (!user) {
    return (
      <MobileShell>
        <AuthWindow />
      </MobileShell>
    );
  }

  return (
    <FinanceProvider>
      <MainApp />
    </FinanceProvider>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
