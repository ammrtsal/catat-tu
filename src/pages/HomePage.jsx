import { ArrowRight, Eye, EyeOff, Smartphone, TrendingDown, Wallet } from 'lucide-react';
import { RetroWindow } from '../components/ui/RetroWindow';
import { AnimatedRupiah } from '../components/ui/AnimatedRupiah';
import { SegmentedProgressBar } from '../components/ui/SegmentedProgressBar';
import { TransactionItem } from '../components/transactions/TransactionItem';
import { useFinance } from '../contexts/FinanceContext';
import { useStaggerList } from '../hooks/useStaggerList';
import { formatRupiah } from '../lib/format';

export function HomePage({
  privacyMode,
  onTogglePrivacy,
  onNavigateTab,
  onEditTransaction,
  onDeleteTransaction,
}) {
  const {
    balances,
    todayTransactions,
    walletsById,
    categoriesById,
    monthlySummary,
    monthlyExpenseRatio,
    loading,
  } = useFinance();

  const recentToday = todayTransactions.slice(0, 5);
  const listRef = useStaggerList(recentToday.map((t) => t.id).join(','));

  return (
    <div className="space-y-4">
      {/* Kartu Total Saldo Gabungan (jendela bertumpuk + Mode Privasi) */}
      <RetroWindow
        title="Total Saldo"
        icon={Wallet}
        stacked
        headerRight={
          <button
            type="button"
            onClick={onTogglePrivacy}
            aria-label={privacyMode ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
            title={privacyMode ? 'Tampilkan saldo' : 'Mode Privasi'}
            className="p-0.5 text-[#0F2A24] hover:opacity-75 cursor-pointer"
          >
            {privacyMode ? (
              <EyeOff className="w-3.5 h-3.5" />
            ) : (
              <Eye className="w-3.5 h-3.5" />
            )}
          </button>
        }
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-[#8FA39B]">
              Total Saldo Gabungan
            </p>
            <p className="text-2xl font-bold text-[#F2EEE3] tracking-tight mt-0.5">
              <AnimatedRupiah value={balances.total} masked={privacyMode} />
            </p>
          </div>
          <span className="text-[9px] px-1.5 py-0.5 bg-[#0F2A24] border border-[#8FA39B]/60 text-[#8FA39B] rounded-[2px] uppercase">
            {privacyMode ? 'PRIVASI ON' : 'LIVE'}
          </span>
        </div>

        {/* 2 Kartu Sejajar: Uang Saku & Uang Mobile */}
        <div className="grid grid-cols-2 gap-2.5 mt-3.5 pt-3.5 border-t border-[#8FA39B]/30">
          <button
            type="button"
            onClick={() => onNavigateTab('saku')}
            className="text-left bg-[#0F2A24] p-2.5 border-[1.5px] border-[#8FA39B]/70 hover:border-[#6EE7B7] rounded-[2px] transition-colors cursor-pointer"
          >
            <span className="text-[10px] text-[#8FA39B] flex items-center gap-1 mb-0.5">
              <Wallet className="w-3 h-3 text-[#6EE7B7]" />
              Uang Saku
            </span>
            <AnimatedRupiah
              value={balances.cash}
              masked={privacyMode}
              className="text-sm font-bold text-[#6EE7B7] block truncate"
            />
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('mobile')}
            className="text-left bg-[#0F2A24] p-2.5 border-[1.5px] border-[#8FA39B]/70 hover:border-[#D8C28A] rounded-[2px] transition-colors cursor-pointer"
          >
            <span className="text-[10px] text-[#8FA39B] flex items-center gap-1 mb-0.5">
              <Smartphone className="w-3 h-3 text-[#D8C28A]" />
              Uang Mobile
            </span>
            <AnimatedRupiah
              value={balances.mobile}
              masked={privacyMode}
              className="text-sm font-bold text-[#D8C28A] block truncate"
            />
          </button>
        </div>
      </RetroWindow>

      {/* Segmented Progress Bar Rasio Pengeluaran Bulan Ini */}
      <RetroWindow title="Rasio Bulan Ini" icon={TrendingDown}>
        <SegmentedProgressBar
          percentage={monthlyExpenseRatio}
          label="Pengeluaran vs Pemasukan"
          sublabel={
            privacyMode
              ? 'Mode privasi aktif • Persentase rasio bulan ini'
              : `Keluar ${formatRupiah(monthlySummary.totalExpense)} dari Masuk ${formatRupiah(
                  monthlySummary.totalIncome
                )}`
          }
        />
      </RetroWindow>

      {/* Daftar 5 Aktivitas Terbaru Hari Ini */}
      <RetroWindow
        title={`Aktivitas Hari Ini (${todayTransactions.length})`}
        headerRight={
          <button
            type="button"
            onClick={() => onNavigateTab('riwayat')}
            className="inline-flex items-center gap-1 text-[10px] font-bold text-[#0F2A24] underline underline-offset-2 hover:opacity-75 cursor-pointer mr-1"
          >
            Semua <ArrowRight className="w-3 h-3" />
          </button>
        }
      >
        {loading ? (
          <p className="text-xs text-[#8FA39B] py-4 text-center">
            Memuat aktivitas hari ini...
          </p>
        ) : recentToday.length === 0 ? (
          <div className="py-4 text-center space-y-2">
            <p className="text-xs text-[#8FA39B]">
              Belum ada aktivitas tercatat hari ini.
            </p>
            <div className="flex justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onNavigateTab('saku')}
                className="text-[11px] px-2.5 py-1.5 bg-[#0F2A24] border border-[#8FA39B] text-[#6EE7B7] hover:border-[#6EE7B7] rounded-[2px] cursor-pointer"
              >
                Buka Uang Saku
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('mobile')}
                className="text-[11px] px-2.5 py-1.5 bg-[#0F2A24] border border-[#8FA39B] text-[#D8C28A] hover:border-[#D8C28A] rounded-[2px] cursor-pointer"
              >
                Buka Uang Mobile
              </button>
            </div>
          </div>
        ) : (
          <div ref={listRef} className="space-y-2">
            {recentToday.map((tx) => (
              <TransactionItem
                key={tx.id}
                transaction={tx}
                category={categoriesById[tx.category_id]}
                sourceWallet={walletsById[tx.wallet_id]}
                targetWallet={walletsById[tx.to_wallet_id]}
                masked={privacyMode}
                onEdit={onEditTransaction}
                onDelete={onDeleteTransaction}
              />
            ))}
          </div>
        )}
      </RetroWindow>
    </div>
  );
}
