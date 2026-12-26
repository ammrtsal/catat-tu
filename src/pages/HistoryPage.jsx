import { useMemo, useState } from 'react';
import { Filter, History } from 'lucide-react';
import { RetroWindow } from '../components/ui/RetroWindow';
import { AnimatedRupiah } from '../components/ui/AnimatedRupiah';
import { WeekdayExpenseCard } from '../components/analytics/WeekdayExpenseCard';
import { TransactionItem } from '../components/transactions/TransactionItem';
import { useFinance } from '../contexts/FinanceContext';
import { useStaggerList } from '../hooks/useStaggerList';
import { computeSummary, filterTransactions } from '../lib/finance';

const PERIOD_OPTIONS = [
  { id: 'today', label: 'Hari Ini' },
  { id: 'week', label: 'Minggu Ini' },
  { id: 'month', label: 'Bulan Ini' },
  { id: 'all', label: 'Semua' },
];

const WALLET_OPTIONS = [
  { id: 'all', label: 'Semua' },
  { id: 'cash', label: 'Saku' },
  { id: 'mobile', label: 'Mobile' },
];

export function HistoryPage({
  privacyMode = false,
  onEditTransaction,
  onDeleteTransaction,
}) {
  const { transactions, balances, walletsById, categoriesById, loading } = useFinance();
  const [periodFilter, setPeriodFilter] = useState('month');
  const [walletFilter, setWalletFilter] = useState('all');

  const selectedWalletId = useMemo(() => {
    if (walletFilter === 'cash') return balances.cashWallet?.id || 'all';
    if (walletFilter === 'mobile') return balances.mobileWallet?.id || 'all';
    return 'all';
  }, [walletFilter, balances.cashWallet, balances.mobileWallet]);

  const filteredTransactions = useMemo(
    () =>
      filterTransactions(transactions, {
        period: periodFilter,
        walletId: selectedWalletId,
      }),
    [transactions, periodFilter, selectedWalletId]
  );

  const summary = useMemo(
    () => computeSummary(filteredTransactions, selectedWalletId),
    [filteredTransactions, selectedWalletId]
  );

  const listRef = useStaggerList(
    `${periodFilter}:${walletFilter}:${filteredTransactions.map((t) => t.id).join(',')}`
  );

  return (
    <div className="space-y-4">
      {/* Filter Periode & Dompet + Ringkasan Periode */}
      <RetroWindow title="Filter Riwayat" icon={Filter} stacked>
        <div className="space-y-3">
          {/* Filter Periode */}
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-[#8FA39B] mb-1.5">
              Periode Waktu
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {PERIOD_OPTIONS.map((opt) => {
                const active = periodFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPeriodFilter(opt.id)}
                    className={`py-1.5 px-1 text-[10px] font-bold rounded-[2px] border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#D8C28A] text-[#0F2A24] border-[#081814]'
                        : 'bg-[#0F2A24] text-[#8FA39B] border-[#8FA39B]/60 hover:text-[#F2EEE3]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filter Dompet */}
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-[#8FA39B] mb-1.5">
              Dompet
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {WALLET_OPTIONS.map((opt) => {
                const active = walletFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setWalletFilter(opt.id)}
                    className={`py-1.5 px-2 text-[11px] font-bold rounded-[2px] border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#D8C28A] text-[#0F2A24] border-[#081814]'
                        : 'bg-[#0F2A24] text-[#8FA39B] border-[#8FA39B]/60 hover:text-[#F2EEE3]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ringkasan Periode */}
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#8FA39B]/30">
            <div className="bg-[#0F2A24] p-2 border border-[#8FA39B]/50 rounded-[2px]">
              <span className="text-[9px] uppercase text-[#8FA39B] block">
                Pemasukan
              </span>
              <AnimatedRupiah
                value={summary.totalIncome}
                masked={privacyMode}
                className="text-[11px] font-bold text-[#6EE7B7] block mt-0.5 truncate"
              />
            </div>
            <div className="bg-[#0F2A24] p-2 border border-[#8FA39B]/50 rounded-[2px]">
              <span className="text-[9px] uppercase text-[#8FA39B] block">
                Pengeluaran
              </span>
              <AnimatedRupiah
                value={summary.totalExpense}
                masked={privacyMode}
                className="text-[11px] font-bold text-[#F28B82] block mt-0.5 truncate"
              />
            </div>
            <div className="bg-[#0F2A24] p-2 border border-[#8FA39B]/50 rounded-[2px]">
              <span className="text-[9px] uppercase text-[#8FA39B] block">
                Pindah Saldo
              </span>
              <AnimatedRupiah
                value={summary.totalTransfer}
                masked={privacyMode}
                className="text-[11px] font-bold text-[#D8C28A] block mt-0.5 truncate"
              />
            </div>
          </div>
        </div>
      </RetroWindow>

      {/* Analisis Pola Hari Pengeluaran (Opsi A — Terhubung dengan Filter Riwayat) */}
      {!loading && (
        <WeekdayExpenseCard
          transactions={filteredTransactions}
          categoriesById={categoriesById}
          periodFilter={periodFilter}
          privacyMode={privacyMode}
        />
      )}

      {/* Daftar Seluruh Aktivitas */}
      <RetroWindow
        title={`Log Transaksi (${filteredTransactions.length})`}
        icon={History}
      >
        {loading ? (
          <p className="text-xs text-[#8FA39B] py-4 text-center">
            Memuat riwayat transaksi...
          </p>
        ) : filteredTransactions.length === 0 ? (
          <p className="text-xs text-[#8FA39B] py-4 text-center">
            Tidak ada transaksi pada filter periode &amp; dompet ini.
          </p>
        ) : (
          <div ref={listRef} className="space-y-2">
            {filteredTransactions.map((tx) => (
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
