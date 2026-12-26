import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeftRight, Calendar, FileText, Pencil, PlusCircle, MinusCircle, Tag } from 'lucide-react';
import { RetroWindow } from '../ui/RetroWindow';
import { RetroButton } from '../ui/RetroButton';
import { useFinance } from '../../contexts/FinanceContext';
import {
  checkInsufficientBalance,
  decodeTransactionNote,
  encodeTransactionNote,
} from '../../lib/finance';
import { formatRupiah } from '../../lib/format';
import { showErrorAlert, showSuccessAlert, showWarningConfirm } from '../../lib/swal';

function toLocalDateTimeInput(isoInput) {
  const date = isoInput ? new Date(isoInput) : new Date();
  const tzOffsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - tzOffsetMs).toISOString().slice(0, 16);
}

function parseDigits(rawValue) {
  const digits = String(rawValue || '').replace(/[^\d]/g, '');
  return digits ? Number(digits) : 0;
}

export function TransactionModal({
  isOpen,
  onClose,
  walletType = 'cash',
  actionDirection = 'in', // 'in' | 'out'
  editingTransaction = null,
}) {
  const {
    wallets,
    walletsById,
    categories,
    categoriesById,
    transactions,
    balances,
    error: financeError,
    refreshData,
    createTransaction,
    updateTransaction,
  } = useFinance();

  const isEditMode = Boolean(editingTransaction);

  const effectiveWalletType = useMemo(() => {
    if (editingTransaction) {
      return walletsById[editingTransaction.wallet_id]?.type || walletType;
    }
    return walletType;
  }, [editingTransaction, walletsById, walletType]);

  const effectiveDirection = useMemo(() => {
    if (editingTransaction) {
      return editingTransaction.type === 'income' ? 'in' : 'out';
    }
    return actionDirection;
  }, [editingTransaction, actionDirection]);

  const sourceWallet =
    effectiveWalletType === 'mobile' ? balances.mobileWallet : balances.cashWallet;
  const targetWallet =
    effectiveWalletType === 'mobile' ? balances.cashWallet : balances.mobileWallet;

  const [txType, setTxType] = useState('income');
  const [amountInput, setAmountInput] = useState('');
  const [adminFeeInput, setAdminFeeInput] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [customLabel, setCustomLabel] = useState('');
  const [note, setNote] = useState('');
  const [txDate, setTxDate] = useState(() => toLocalDateTimeInput());
  const [submitting, setSubmitting] = useState(false);

  const availableCategories = useMemo(
    () => categories.filter((c) => c.type === txType),
    [categories, txType]
  );

  const selectedCategory = categoriesById[selectedCategoryId] || null;
  const isCustomSelected = selectedCategory?.name?.toLowerCase() === 'custom';

  // Reset / Populate state ketika modal dibuka
  useEffect(() => {
    if (!isOpen) return;

    if (editingTransaction) {
      const cat = categoriesById[editingTransaction.category_id];
      const isCatCustom = cat?.name?.toLowerCase() === 'custom';
      const decoded = decodeTransactionNote(editingTransaction.note, isCatCustom);

      setTxType(editingTransaction.type);
      setAmountInput(String(editingTransaction.amount || ''));
      setAdminFeeInput(
        editingTransaction.admin_fee > 0 ? String(editingTransaction.admin_fee) : ''
      );
      setSelectedCategoryId(editingTransaction.category_id || '');
      setCustomLabel(decoded.customLabel);
      setNote(decoded.noteText);
      setTxDate(toLocalDateTimeInput(editingTransaction.transaction_date));
      return;
    }

    const defaultType = effectiveDirection === 'in' ? 'income' : 'expense';
    setTxType(defaultType);
    setAmountInput('');
    setAdminFeeInput('');
    setCustomLabel('');
    setNote('');
    setTxDate(toLocalDateTimeInput());

    const matchingCats = categories.filter((c) => c.type === defaultType);
    setSelectedCategoryId(matchingCats[0]?.id || '');
  }, [isOpen, editingTransaction, effectiveDirection, categories, categoriesById]);

  // Sinkronkan kategori default saat toggle antara expense <-> transfer
  useEffect(() => {
    if (!isOpen) return;
    if (availableCategories.length === 0) return;

    const currentValid = availableCategories.some((c) => c.id === selectedCategoryId);
    if (!currentValid) {
      if (txType === 'transfer') {
        const preferredName = effectiveWalletType === 'mobile' ? 'Penarikan' : 'Top Up';
        const match = availableCategories.find(
          (c) => c.name.toLowerCase() === preferredName.toLowerCase()
        );
        setSelectedCategoryId(match?.id || availableCategories[0].id);
      } else {
        setSelectedCategoryId(availableCategories[0].id);
      }
    }
  }, [isOpen, txType, availableCategories, selectedCategoryId, effectiveWalletType]);

  const numericAmount = parseDigits(amountInput);
  const numericAdminFee = txType === 'income' ? 0 : parseDigits(adminFeeInput);

  const modalTitle = useMemo(() => {
    if (isEditMode) return 'Edit Transaksi';
    const walletLabel = effectiveWalletType === 'mobile' ? 'Mobile' : 'Saku';
    if (effectiveDirection === 'in') return `Tambah ${walletLabel}`;
    return txType === 'transfer'
      ? effectiveWalletType === 'mobile'
        ? 'Penarikan Tunai'
        : 'Top Up Mobile'
      : `Kurang ${walletLabel}`;
  }, [isEditMode, effectiveWalletType, effectiveDirection, txType]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!sourceWallet) {
      await refreshData();
      showErrorAlert(
        'Dompet Tidak Ditemukan',
        financeError
          ? `Gagal mengakses database: ${financeError}`
          : 'Data dompet belum terbaca dari Supabase. Pastikan skrip izin (GRANT) di SQL Editor sudah dijalankan lalu muat ulang.'
      );
      return;
    }

    if (numericAmount <= 0) {
      showErrorAlert('Nominal Tidak Valid', 'Masukkan nominal lebih dari Rp 0.');
      return;
    }

    if (isCustomSelected && !customLabel.trim()) {
      showErrorAlert(
        'Keterangan Custom Kosong',
        'Ketik keterangan untuk kategori Custom (misalnya: Uang Saku Awal atau Jual Barang).'
      );
      return;
    }

    if (txType === 'transfer' && !targetWallet) {
      showErrorAlert('Dompet Tujuan Tidak Ada', 'Dompet tujuan tidak ditemukan.');
      return;
    }

    // Peringatan saldo tidak cukup (sesuai poin yang disepakati)
    const balanceCheck = checkInsufficientBalance({
      wallets,
      transactions,
      sourceWalletId: sourceWallet.id,
      type: txType,
      amount: numericAmount,
      adminFee: numericAdminFee,
      editingTransaction,
    });

    if (balanceCheck.isInsufficient) {
      const confirmed = await showWarningConfirm({
        title: 'Saldo Tidak Mencukupi',
        text: `Saldo ${sourceWallet.name} hanya ${formatRupiah(
          balanceCheck.availableBalance
        )}, sedangkan total keluar ${formatRupiah(
          balanceCheck.requiredOutflow
        )} (kurang ${formatRupiah(balanceCheck.shortfall)}). Tetap simpan transaksi ini?`,
        confirmText: 'Tetap Simpan',
        cancelText: 'Periksa Lagi',
      });

      if (!confirmed) return;
    }

    setSubmitting(true);
    try {
      const finalNote = encodeTransactionNote(
        isCustomSelected ? customLabel : '',
        note
      );
      const isoDate = txDate ? new Date(txDate).toISOString() : new Date().toISOString();

      const payload = {
        type: txType,
        wallet_id: sourceWallet.id,
        to_wallet_id: txType === 'transfer' ? targetWallet.id : null,
        category_id: selectedCategoryId || null,
        amount: numericAmount,
        admin_fee: numericAdminFee,
        note: finalNote,
        transaction_date: isoDate,
      };

      if (isEditMode) {
        await updateTransaction(editingTransaction.id, payload);
        await showSuccessAlert(
          'Berhasil Diperbarui!',
          `Transaksi ${formatRupiah(numericAmount)} telah diperbarui.`
        );
      } else {
        await createTransaction(payload);

        let successText = `Transaksi ${formatRupiah(numericAmount)} berhasil disimpan.`;
        if (txType === 'transfer') {
          const actionName = effectiveWalletType === 'mobile' ? 'Penarikan' : 'Top Up';
          successText = `${actionName} ${formatRupiah(numericAmount)} dipindahkan ke ${targetWallet.name}.`;
        } else if (txType === 'income') {
          successText = `Pemasukan ${formatRupiah(numericAmount)} ditambahkan ke ${sourceWallet.name}.`;
        } else {
          successText = `Pengeluaran ${formatRupiah(numericAmount)} dicatat dari ${sourceWallet.name}.`;
        }

        await showSuccessAlert('Berhasil!', successText);
      }

      onClose();
    } catch (err) {
      showErrorAlert('Gagal Menyimpan', err.message || 'Terjadi kesalahan saat menyimpan transaksi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#081814]/80 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="w-full max-w-[400px] max-h-[90dvh] overflow-y-auto"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
          >
            <RetroWindow
              title={modalTitle}
              icon={
                txType === 'transfer'
                  ? ArrowLeftRight
                  : effectiveDirection === 'in'
                    ? PlusCircle
                    : MinusCircle
              }
              onClose={onClose}
              stacked
            >
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {/* Info Dompet Aktif */}
                <div className="flex items-center justify-between px-2.5 py-2 bg-[#0F2A24] border border-[#8FA39B]/60 rounded-[2px] text-[11px]">
                  <span className="text-[#8FA39B]">
                    Dompet: <strong className="text-[#F2EEE3]">{sourceWallet?.name || '-'}</strong>
                  </span>
                  <span className="font-bold text-[#D8C28A]">
                    {formatRupiah(
                      effectiveWalletType === 'mobile' ? balances.mobile : balances.cash
                    )}
                  </span>
                </div>

                {/* Toggle Jenis Pilihan saat Keluar (-) */}
                {effectiveDirection === 'out' && (
                  <div className="grid grid-cols-2 gap-2 p-1 bg-[#0F2A24] border border-[#8FA39B]/70 rounded-[2px]">
                    <button
                      type="button"
                      onClick={() => setTxType('expense')}
                      className={`py-2 px-2 text-[11px] font-bold uppercase tracking-wide rounded-[2px] transition-colors cursor-pointer ${
                        txType === 'expense'
                          ? 'bg-[#F28B82] text-[#0F2A24]'
                          : 'text-[#8FA39B] hover:text-[#F2EEE3]'
                      }`}
                    >
                      {effectiveWalletType === 'mobile' ? 'Transfer / Belanja' : 'Pengeluaran'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTxType('transfer')}
                      className={`py-2 px-2 text-[11px] font-bold uppercase tracking-wide rounded-[2px] transition-colors cursor-pointer ${
                        txType === 'transfer'
                          ? 'bg-[#D8C28A] text-[#0F2A24]'
                          : 'text-[#8FA39B] hover:text-[#F2EEE3]'
                      }`}
                    >
                      {effectiveWalletType === 'mobile' ? 'Penarikan Tunai' : 'Top Up Mobile'}
                    </button>
                  </div>
                )}

                {/* Nominal */}
                <div>
                  <label
                    htmlFor="tx-amount"
                    className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#D8C28A] mb-1.5"
                  >
                    <span>Nominal (Rp)</span>
                    {numericAmount > 0 && (
                      <span className="text-[#F2EEE3]">{formatRupiah(numericAmount)}</span>
                    )}
                  </label>
                  <input
                    id="tx-amount"
                    type="text"
                    inputMode="numeric"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="Contoh: 50000"
                    required
                    className="w-full px-3 py-2.5 bg-[#0F2A24] text-[#F2EEE3] placeholder:text-[#8FA39B]/50 text-sm font-bold border-[1.5px] border-[#8FA39B] rounded-[2px] focus:outline-none focus:border-[#D8C28A]"
                  />
                </div>

                {/* Pilihan Kategori */}
                <div>
                  <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#D8C28A] mb-1.5">
                    <Tag className="w-3.5 h-3.5" />
                    Kategori
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {availableCategories.map((cat) => {
                      const active = cat.id === selectedCategoryId;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSelectedCategoryId(cat.id)}
                          className={`px-2.5 py-1.5 text-[11px] font-bold border rounded-[2px] transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#D8C28A] text-[#0F2A24] border-[#081814]'
                              : 'bg-[#0F2A24] text-[#F2EEE3] border-[#8FA39B]/70 hover:border-[#D8C28A]'
                          }`}
                        >
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Input Khusus Kategori Custom */}
                {isCustomSelected && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <label
                      htmlFor="tx-custom-label"
                      className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6EE7B7] mb-1.5"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Ketik Uang Apa (Custom) *
                    </label>
                    <input
                      id="tx-custom-label"
                      type="text"
                      value={customLabel}
                      onChange={(e) => setCustomLabel(e.target.value)}
                      placeholder="mis. Uang Saku Awal / Jual Barang / Titipan"
                      required
                      className="w-full px-3 py-2 bg-[#0F2A24] text-[#F2EEE3] placeholder:text-[#8FA39B]/50 text-xs border-[1.5px] border-[#6EE7B7] rounded-[2px] focus:outline-none focus:border-[#D8C28A]"
                    />
                  </motion.div>
                )}

                {/* Biaya Admin Opsional (untuk expense & transfer) */}
                {txType !== 'income' && (
                  <div>
                    <label
                      htmlFor="tx-admin-fee"
                      className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#8FA39B] mb-1.5"
                    >
                      <span>Biaya Admin (Opsional)</span>
                      {numericAdminFee > 0 && (
                        <span className="text-[#F28B82]">{formatRupiah(numericAdminFee)}</span>
                      )}
                    </label>
                    <input
                      id="tx-admin-fee"
                      type="text"
                      inputMode="numeric"
                      value={adminFeeInput}
                      onChange={(e) => setAdminFeeInput(e.target.value.replace(/[^\d]/g, ''))}
                      placeholder="0 (kosongkan jika gratis)"
                      className="w-full px-3 py-2 bg-[#0F2A24] text-[#F2EEE3] placeholder:text-[#8FA39B]/50 text-xs border-[1.5px] border-[#8FA39B] rounded-[2px] focus:outline-none focus:border-[#D8C28A]"
                    />
                  </div>
                )}

                {/* Tanggal & Waktu */}
                <div>
                  <label
                    htmlFor="tx-date"
                    className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8FA39B] mb-1.5"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    Tanggal &amp; Jam
                  </label>
                  <input
                    id="tx-date"
                    type="datetime-local"
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-[#0F2A24] text-[#F2EEE3] text-xs border-[1.5px] border-[#8FA39B] rounded-[2px] focus:outline-none focus:border-[#D8C28A]"
                  />
                </div>

                {/* Catatan Singkat */}
                <div>
                  <label
                    htmlFor="tx-note"
                    className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8FA39B] mb-1.5"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Catatan Singkat (Opsional)
                  </label>
                  <input
                    id="tx-note"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="mis. Makan siang / Transfer ke rekening"
                    className="w-full px-3 py-2 bg-[#0F2A24] text-[#F2EEE3] placeholder:text-[#8FA39B]/50 text-xs border-[1.5px] border-[#8FA39B] rounded-[2px] focus:outline-none focus:border-[#D8C28A]"
                  />
                </div>

                {/* Aksi Simpan / Batal */}
                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <RetroButton variant="secondary" onClick={onClose} disabled={submitting}>
                    Batal
                  </RetroButton>
                  <RetroButton type="submit" variant="primary" disabled={submitting}>
                    {submitting ? 'Menyimpan...' : isEditMode ? 'Simpan Edit' : 'Simpan'}
                  </RetroButton>
                </div>
              </form>
            </RetroWindow>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
