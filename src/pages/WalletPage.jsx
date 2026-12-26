import { useMemo } from 'react';
import { ArrowDownLeft, ArrowUpRight, Minus, Plus, Smartphone, Wallet } from 'lucide-react';
import { RetroWindow } from '../components/ui/RetroWindow';
import { RetroButton } from '../components/ui/RetroButton';
import { AnimatedRupiah } from '../components/ui/AnimatedRupiah';
import { TransactionItem } from '../components/transactions/TransactionItem';
import { useFinance } from '../contexts/FinanceContext';
import { useStaggerList } from '../hooks/useStaggerList';
import { filterTransactions } from '../lib/finance';

/**
 * Halaman khusus dompet (dipakai bersama untuk tab Saku dan tab Mobile).
 */
export function WalletPage({
  walletType = 'cash', // 'cash' | 'mobile'
  privacyMode = false,
  onOpenModal,
  onEditTransaction,
  onDeleteTransaction,
}) {
  const {
    transactions,
    balances,
    walletsById,
    categoriesById,
    cashMonthlyFlow,
    mobileMonthlyFlow,
    loading,
  } = useFinance();

  const isMobileWallet = walletType === 'mobile';
  const wallet = isMobileWallet ? balances.mobileWallet : balances.cashWallet;
  const walletBalance = isMobileWallet ? balances.mobile : balances.cash;
  const monthlyFlow = isMobileWallet ? mobileMonthlyFlow : cashMonthlyFlow;

  const walletTransactions = useMemo(() => {
    if (!wallet) return [];
    return filterTransactions(transactions, { walletId: wallet.id });
  }, [transactions, wallet]);

  const listRef = useStaggerList(
    `${walletType}:${walletTransactions.map((t) => t.id).join(',')}`
  );

  return (
    <div className="space-y-4">
      {/* Header Saldo Dompet + Ringkasan Bulan Ini */}
      <RetroWindow
        title={isMobileWallet ? 'Dompet Mobile' : 'Dompet Saku'}
        icon={isMobileWallet ? Smartphone : Wallet}
        stacked
      >
        <p className="text-[10px] uppercase tracking-widest text-[#8FA39B]">
          Saldo {isMobileWallet ? 'Uang Mobile' : 'Uang Saku (Tunai)'}
        </p>
        <p
          className={`text-2xl font-bold tracking-tight mt-0.5 ${
            isMobileWallet ? 'text-[#D8C28A]' : 'text-[#6EE7B7]'
          }`}
        >
          <AnimatedRupiah value={walletBalance} masked={privacyMode} />
        </p>

        <div className="grid grid-cols-2 gap-2.5 mt-3 pt-3 border-t border-[#8FA39B]/30">
          <div className="bg-[#0F2A24] p-2.5 border border-[#8FA39B]/60 rounded-[2px]">
            <span className="text-[10px] text-[#8FA39B] flex items-center gap-1">
              <ArrowDownLeft className="w-3 h-3 text-[#6EE7B7]" />
              Masuk Bulan Ini
            </span>
            <AnimatedRupiah
              value={monthlyFlow.moneyIn}
              masked={privacyMode}
              className="text-xs font-bold text-[#6EE7B7] block mt-0.5"
            />
          </div>

          <div className="bg-[#0F2A24] p-2.5 border border-[#8FA39B]/60 rounded-[2px]">
            <span className="text-[10px] text-[#8FA39B] flex items-center gap-1">
              <ArrowUpRight className="w-3 h-3 text-[#F28B82]" />
              Keluar Bulan Ini
            </span>
            <AnimatedRupiah
              value={monthlyFlow.moneyOut}
              masked={privacyMode}
              className="text-xs font-bold text-[#F28B82] block mt-0.5"
            />
          </div>
        </div>

        {/* Dua Tombol Aksi Besar: [ + Tambah ] & [ - Kurang ] */}
        <div className="grid grid-cols-2 gap-2.5 mt-3.5">
          <RetroButton
            variant="income"
            onClick={() => onOpenModal(walletType, 'in')}
            className="py-3"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            Tambah
          </RetroButton>
          <RetroButton
            variant="expense"
            onClick={() => onOpenModal(walletType, 'out')}
            className="py-3"
          >
            <Minus className="w-4 h-4 stroke-[2.5]" />
            Kurang
          </RetroButton>
        </div>

        <p className="mt-2.5 text-[10px] text-[#8FA39B]">
          {isMobileWallet
            ? 'Tip: Tekan Kurang untuk mencatat Transfer/QRIS atau Penarikan Tunai ke Uang Saku.'
            : 'Tip: Tekan Kurang untuk mencatat Pengeluaran Tunai atau Top Up/Setor ke Uang Mobile.'}
        </p>
      </RetroWindow>

      {/* Daftar Riwayat Khusus Dompet */}
      <RetroWindow
        title={`Riwayat ${isMobileWallet ? 'Mobile' : 'Saku'} (${walletTransactions.length})`}
      >
        {loading ? (
          <p className="text-xs text-[#8FA39B] py-4 text-center">
            Memuat riwayat dompet...
          </p>
        ) : walletTransactions.length === 0 ? (
          <p className="text-xs text-[#8FA39B] py-4 text-center">
            Belum ada transaksi untuk {isMobileWallet ? 'Uang Mobile' : 'Uang Saku'}.
            Tekan tombol <strong>+ Tambah</strong> di atas untuk mulai mencatat.
          </p>
        ) : (
          <div ref={listRef} className="space-y-2">
            {walletTransactions.map((tx) => (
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
