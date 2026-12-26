/**
 * Logika bisnis & perhitungan saldo dinamis Catat tu!
 * Mengacu pada Matriks Perubahan Saldo di READMECatattu!.md:
 * - income   : wallet_id (+amount)
 * - expense  : wallet_id (-(amount + admin_fee)) -> masuk Total Pengeluaran
 * - transfer : wallet_id (-(amount + admin_fee)), to_wallet_id (+amount)
 *              -> hanya admin_fee (> 0) yang masuk Total Pengeluaran
 */

export function toNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

/**
 * Menghitung saldo dinamis per dompet dari initial_balance + mutasi transaksi.
 */
export function computeWalletBalances(wallets = [], transactions = []) {
  const balanceMap = {};
  for (const wallet of wallets) {
    balanceMap[wallet.id] = toNumber(wallet.initial_balance);
  }

  for (const tx of transactions) {
    const amount = toNumber(tx.amount);
    const adminFee = toNumber(tx.admin_fee);

    if (tx.type === 'income') {
      if (tx.wallet_id in balanceMap) {
        balanceMap[tx.wallet_id] += amount;
      }
    } else if (tx.type === 'expense') {
      if (tx.wallet_id in balanceMap) {
        balanceMap[tx.wallet_id] -= amount + adminFee;
      }
    } else if (tx.type === 'transfer') {
      if (tx.wallet_id in balanceMap) {
        balanceMap[tx.wallet_id] -= amount + adminFee;
      }
      if (tx.to_wallet_id && tx.to_wallet_id in balanceMap) {
        balanceMap[tx.to_wallet_id] += amount;
      }
    }
  }

  const cashWallet = wallets.find((w) => w.type === 'cash') || null;
  const mobileWallet = wallets.find((w) => w.type === 'mobile') || null;

  const cash = cashWallet ? balanceMap[cashWallet.id] ?? 0 : 0;
  const mobile = mobileWallet ? balanceMap[mobileWallet.id] ?? 0 : 0;

  return {
    byWalletId: balanceMap,
    cash,
    mobile,
    total: cash + mobile,
    cashWallet,
    mobileWallet,
  };
}

/**
 * Cek apakah tanggal masuk dalam rentang periode ('today' | 'week' | 'month' | 'all').
 */
export function isDateInPeriod(dateInput, period, referenceDate = new Date()) {
  if (!period || period === 'all') return true;
  if (!dateInput) return false;

  const target = new Date(dateInput);
  if (Number.isNaN(target.getTime())) return false;

  const now = new Date(referenceDate);

  if (period === 'today') {
    return (
      target.getFullYear() === now.getFullYear() &&
      target.getMonth() === now.getMonth() &&
      target.getDate() === now.getDate()
    );
  }

  if (period === 'week') {
    // Senin sebagai awal minggu (standar Indonesia)
    const day = now.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 7);

    return target >= startOfWeek && target < endOfWeek;
  }

  if (period === 'month') {
    return (
      target.getFullYear() === now.getFullYear() &&
      target.getMonth() === now.getMonth()
    );
  }

  return true;
}

/**
 * Filter daftar transaksi berdasarkan periode dan/atau dompet.
 */
export function filterTransactions(
  transactions = [],
  { period = 'all', walletId = 'all' } = {}
) {
  return transactions.filter((tx) => {
    if (!isDateInPeriod(tx.transaction_date, period)) {
      return false;
    }

    if (walletId && walletId !== 'all') {
      const touchesSource = tx.wallet_id === walletId;
      const touchesTarget = tx.type === 'transfer' && tx.to_wallet_id === walletId;
      if (!touchesSource && !touchesTarget) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Hitung ringkasan Pemasukan, Pengeluaran, dan Pindah Saldo untuk daftar transaksi.
 * Jika walletId diberikan (bukan 'all'), angka dihitung khusus dari sudut pandang dompet tersebut.
 */
export function computeSummary(transactions = [], walletId = 'all') {
  let totalIncome = 0;
  let totalExpense = 0;
  let totalTransfer = 0;

  for (const tx of transactions) {
    const amount = toNumber(tx.amount);
    const adminFee = toNumber(tx.admin_fee);

    if (tx.type === 'income') {
      if (walletId === 'all' || tx.wallet_id === walletId) {
        totalIncome += amount;
      }
    } else if (tx.type === 'expense') {
      if (walletId === 'all' || tx.wallet_id === walletId) {
        totalExpense += amount + adminFee;
      }
    } else if (tx.type === 'transfer') {
      if (walletId === 'all') {
        totalTransfer += amount;
        if (adminFee > 0) {
          totalExpense += adminFee;
        }
      } else {
        if (tx.wallet_id === walletId) {
          totalTransfer += amount;
          if (adminFee > 0) {
            totalExpense += adminFee;
          }
        } else if (tx.to_wallet_id === walletId) {
          // Masuk ke dompet tujuan dihitung sebagai arus masuk dompet tersebut
          totalTransfer += amount;
        }
      }
    }
  }

  return {
    totalIncome,
    totalExpense,
    totalTransfer,
  };
}

/**
 * Hitung ringkasan masuk/keluar khusus 1 dompet dalam periode tertentu (untuk header Saku/Mobile).
 */
export function computeWalletMonthlyFlow(transactions = [], walletId, referenceDate = new Date()) {
  if (!walletId) {
    return { moneyIn: 0, moneyOut: 0 };
  }

  let moneyIn = 0;
  let moneyOut = 0;

  for (const tx of transactions) {
    if (!isDateInPeriod(tx.transaction_date, 'month', referenceDate)) {
      continue;
    }

    const amount = toNumber(tx.amount);
    const adminFee = toNumber(tx.admin_fee);

    if (tx.type === 'income' && tx.wallet_id === walletId) {
      moneyIn += amount;
    } else if (tx.type === 'expense' && tx.wallet_id === walletId) {
      moneyOut += amount + adminFee;
    } else if (tx.type === 'transfer') {
      if (tx.to_wallet_id === walletId) {
        moneyIn += amount;
      }
      if (tx.wallet_id === walletId) {
        moneyOut += amount + adminFee;
      }
    }
  }

  return { moneyIn, moneyOut };
}

/**
 * Hitung rasio pengeluaran bulan ini (%) untuk Segmented Progress Bar.
 * Basis: Total Pengeluaran bulan ini / Total Pemasukan bulan ini.
 */
export function computeMonthlyExpenseRatio(monthlyIncome, monthlyExpense) {
  if (monthlyExpense <= 0) return 0;
  if (monthlyIncome <= 0) return 100;
  return Math.min(100, Math.round((monthlyExpense / monthlyIncome) * 100));
}

/**
 * Hitung dampak transaksi terhadap dompet sumber untuk validasi peringatan saldo kurang.
 * Jika sedang mengedit transaksi lama, saldo efektif mengembalikan dampak transaksi lama terlebih dahulu.
 */
export function checkInsufficientBalance({
  wallets = [],
  transactions = [],
  sourceWalletId,
  type,
  amount,
  adminFee = 0,
  editingTransaction = null,
}) {
  if (type === 'income') {
    return {
      isInsufficient: false,
      availableBalance: 0,
      requiredOutflow: 0,
      shortfall: 0,
    };
  }

  const effectiveTransactions = editingTransaction
    ? transactions.filter((tx) => tx.id !== editingTransaction.id)
    : transactions;

  const { byWalletId } = computeWalletBalances(wallets, effectiveTransactions);
  const availableBalance = byWalletId[sourceWalletId] ?? 0;
  const requiredOutflow = toNumber(amount) + toNumber(adminFee);
  const shortfall = Math.max(0, requiredOutflow - availableBalance);

  return {
    isInsufficient: requiredOutflow > availableBalance,
    availableBalance,
    requiredOutflow,
    shortfall,
  };
}

/**
 * Helper encode & decode label kategori Custom pada kolom note.
 * Format di DB: "[Label Custom] catatan tambahan" atau "[Label Custom]"
 */
const CUSTOM_NOTE_REGEX = /^\[([^\]]+)\](?:\s+(.*))?$/s;

export function encodeTransactionNote(customLabel, noteText) {
  const cleanCustom = String(customLabel || '').trim();
  const cleanNote = String(noteText || '').trim();

  if (!cleanCustom) {
    return cleanNote || null;
  }
  return cleanNote ? `[${cleanCustom}] ${cleanNote}` : `[${cleanCustom}]`;
}

export function decodeTransactionNote(rawNote, isCustomCategory = false) {
  const text = String(rawNote || '').trim();
  if (!text) {
    return { customLabel: '', noteText: '' };
  }

  if (isCustomCategory) {
    const match = text.match(CUSTOM_NOTE_REGEX);
    if (match) {
      return {
        customLabel: match[1].trim(),
        noteText: (match[2] || '').trim(),
      };
    }
    return { customLabel: text, noteText: '' };
  }

  return { customLabel: '', noteText: text };
}

const WEEKDAY_META = [
  { index: 0, shortLabel: 'Sen', fullLabel: 'Senin', jsDay: 1 },
  { index: 1, shortLabel: 'Sel', fullLabel: 'Selasa', jsDay: 2 },
  { index: 2, shortLabel: 'Rab', fullLabel: 'Rabu', jsDay: 3 },
  { index: 3, shortLabel: 'Kam', fullLabel: 'Kamis', jsDay: 4 },
  { index: 4, shortLabel: 'Jum', fullLabel: 'Jumat', jsDay: 5 },
  { index: 5, shortLabel: 'Sab', fullLabel: 'Sabtu', jsDay: 6 },
  { index: 6, shortLabel: 'Min', fullLabel: 'Minggu', jsDay: 0 },
];

/**
 * Menganalisis pola pengeluaran (type === 'expense') berdasarkan hari dalam seminggu (Senin-Minggu)
 * serta menghitung 3 kategori pengeluaran terbesar dari daftar transaksi yang sudah difilter.
 */
export function computeWeekdayExpenseAnalysis(transactions = [], categoriesById = {}) {
  const days = WEEKDAY_META.map((meta) => ({
    ...meta,
    count: 0,
    totalAmount: 0,
  }));

  const categoryTotals = {};
  let totalExpenseCount = 0;
  let totalExpenseAmount = 0;

  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;

    const date = new Date(tx.transaction_date);
    if (Number.isNaN(date.getTime())) continue;

    const jsDay = date.getDay();
    const dayBucket = days.find((d) => d.jsDay === jsDay);
    const spend = toNumber(tx.amount) + toNumber(tx.admin_fee);

    if (dayBucket) {
      dayBucket.count += 1;
      dayBucket.totalAmount += spend;
    }

    totalExpenseCount += 1;
    totalExpenseAmount += spend;

    const cat = categoriesById[tx.category_id];
    const catName = cat?.name || 'Lainnya';
    if (!categoryTotals[catName]) {
      categoryTotals[catName] = { name: catName, count: 0, totalAmount: 0 };
    }
    categoryTotals[catName].count += 1;
    categoryTotals[catName].totalAmount += spend;
  }

  let mostFrequentDay = null;
  let highestSpendDay = null;

  for (const day of days) {
    if (day.count > 0) {
      if (
        !mostFrequentDay ||
        day.count > mostFrequentDay.count ||
        (day.count === mostFrequentDay.count && day.totalAmount > mostFrequentDay.totalAmount)
      ) {
        mostFrequentDay = day;
      }
    }

    if (day.totalAmount > 0) {
      if (
        !highestSpendDay ||
        day.totalAmount > highestSpendDay.totalAmount ||
        (day.totalAmount === highestSpendDay.totalAmount && day.count > highestSpendDay.count)
      ) {
        highestSpendDay = day;
      }
    }
  }

  const maxCount = days.reduce((max, d) => Math.max(max, d.count), 0);
  const maxAmount = days.reduce((max, d) => Math.max(max, d.totalAmount), 0);

  const topCategories = Object.values(categoryTotals)
    .sort((a, b) => b.totalAmount - a.totalAmount)
    .slice(0, 3)
    .map((item) => ({
      ...item,
      percentage:
        totalExpenseAmount > 0
          ? Math.round((item.totalAmount / totalExpenseAmount) * 100)
          : 0,
    }));

  return {
    days,
    maxCount,
    maxAmount,
    mostFrequentDay,
    highestSpendDay,
    totalExpenseCount,
    totalExpenseAmount,
    topCategories,
  };
}

