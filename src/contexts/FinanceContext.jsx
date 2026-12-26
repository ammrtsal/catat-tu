import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import {
  computeMonthlyExpenseRatio,
  computeSummary,
  computeWalletBalances,
  computeWalletMonthlyFlow,
  filterTransactions,
} from '../lib/finance';

const FinanceContext = createContext(null);

const DEFAULT_CATEGORIES = [
  { name: 'Saldo Awal', type: 'income', icon: 'wallet' },
  { name: 'Gaji', type: 'income', icon: 'briefcase' },
  { name: 'Bonus', type: 'income', icon: 'sparkles' },
  { name: 'Custom', type: 'income', icon: 'pencil' },
  { name: 'Makan', type: 'expense', icon: 'utensils' },
  { name: 'Belanja', type: 'expense', icon: 'shopping-bag' },
  { name: 'Transfer', type: 'expense', icon: 'send' },
  { name: 'Tagihan', type: 'expense', icon: 'receipt' },
  { name: 'Transport', type: 'expense', icon: 'car' },
  { name: 'Custom', type: 'expense', icon: 'pencil' },
  { name: 'Penarikan', type: 'transfer', icon: 'arrow-down-left' },
  { name: 'Top Up', type: 'transfer', icon: 'arrow-up-right' },
];

export function FinanceProvider({ children }) {
  const { user } = useAuth();
  const [wallets, setWallets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const ensureDefaultSetupIfNeeded = useCallback(async (userId, currentWallets, currentCategories) => {
    let nextWallets = currentWallets;
    let nextCategories = currentCategories;

    if (currentWallets.length === 0) {
      const { data: insertedWallets, error: walletErr } = await supabase
        .from('wallets')
        .upsert(
          [
            { user_id: userId, name: 'Uang Saku', type: 'cash', initial_balance: 0 },
            { user_id: userId, name: 'Uang Mobile', type: 'mobile', initial_balance: 0 },
          ],
          { onConflict: 'user_id,type' }
        )
        .select('*');

      if (walletErr) throw walletErr;
      nextWallets = insertedWallets || [];
    }

    if (currentCategories.length === 0) {
      const { data: insertedCats, error: catErr } = await supabase
        .from('categories')
        .insert(DEFAULT_CATEGORIES.map((c) => ({ ...c, user_id: userId })))
        .select('*');

      if (catErr) throw catErr;
      nextCategories = insertedCats || [];
    }

    return { nextWallets, nextCategories };
  }, []);

  const refreshData = useCallback(async () => {
    if (!supabase || !user) {
      setWallets([]);
      setCategories([]);
      setTransactions([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [walletsRes, categoriesRes, transactionsRes] = await Promise.all([
        supabase
          .from('wallets')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true }),
        supabase
          .from('categories')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true }),
        supabase
          .from('transactions')
          .select('*')
          .eq('user_id', user.id)
          .order('transaction_date', { ascending: false })
          .order('created_at', { ascending: false }),
      ]);

      if (walletsRes.error) throw walletsRes.error;
      if (categoriesRes.error) throw categoriesRes.error;
      if (transactionsRes.error) throw transactionsRes.error;

      const { nextWallets, nextCategories } = await ensureDefaultSetupIfNeeded(
        user.id,
        walletsRes.data || [],
        categoriesRes.data || []
      );

      setWallets(nextWallets);
      setCategories(nextCategories);
      setTransactions(transactionsRes.data || []);
    } catch (err) {
      setError(err.message || 'Gagal memuat data keuangan.');
    } finally {
      setLoading(false);
    }
  }, [user, ensureDefaultSetupIfNeeded]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const createTransaction = useCallback(
    async ({
      type,
      wallet_id,
      to_wallet_id = null,
      category_id = null,
      amount,
      admin_fee = 0,
      note = null,
      transaction_date,
    }) => {
      if (!supabase || !user) {
        throw new Error('Sesi pengguna tidak aktif.');
      }

      const payload = {
        user_id: user.id,
        type,
        wallet_id,
        to_wallet_id: type === 'transfer' ? to_wallet_id : null,
        category_id: category_id || null,
        amount: Math.round(Number(amount)),
        admin_fee: type === 'income' ? 0 : Math.max(0, Math.round(Number(admin_fee) || 0)),
        note: note?.trim() || null,
        transaction_date: transaction_date || new Date().toISOString(),
      };

      const { data, error: insertErr } = await supabase
        .from('transactions')
        .insert(payload)
        .select('*')
        .single();

      if (insertErr) throw insertErr;

      await refreshData();
      return data;
    },
    [user, refreshData]
  );

  const updateTransaction = useCallback(
    async (
      id,
      {
        type,
        wallet_id,
        to_wallet_id = null,
        category_id = null,
        amount,
        admin_fee = 0,
        note = null,
        transaction_date,
      }
    ) => {
      if (!supabase || !user) {
        throw new Error('Sesi pengguna tidak aktif.');
      }

      const payload = {
        type,
        wallet_id,
        to_wallet_id: type === 'transfer' ? to_wallet_id : null,
        category_id: category_id || null,
        amount: Math.round(Number(amount)),
        admin_fee: type === 'income' ? 0 : Math.max(0, Math.round(Number(admin_fee) || 0)),
        note: note?.trim() || null,
        transaction_date: transaction_date || new Date().toISOString(),
      };

      const { data, error: updateErr } = await supabase
        .from('transactions')
        .update(payload)
        .eq('id', id)
        .eq('user_id', user.id)
        .select('*')
        .single();

      if (updateErr) throw updateErr;

      await refreshData();
      return data;
    },
    [user, refreshData]
  );

  const deleteTransaction = useCallback(
    async (id) => {
      if (!supabase || !user) {
        throw new Error('Sesi pengguna tidak aktif.');
      }

      const { error: deleteErr } = await supabase
        .from('transactions')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (deleteErr) throw deleteErr;

      await refreshData();
    },
    [user, refreshData]
  );

  const balances = useMemo(
    () => computeWalletBalances(wallets, transactions),
    [wallets, transactions]
  );

  const categoriesById = useMemo(() => {
    const map = {};
    for (const cat of categories) {
      map[cat.id] = cat;
    }
    return map;
  }, [categories]);

  const walletsById = useMemo(() => {
    const map = {};
    for (const wallet of wallets) {
      map[wallet.id] = wallet;
    }
    return map;
  }, [wallets]);

  const monthlyTransactions = useMemo(
    () => filterTransactions(transactions, { period: 'month' }),
    [transactions]
  );

  const monthlySummary = useMemo(
    () => computeSummary(monthlyTransactions, 'all'),
    [monthlyTransactions]
  );

  const monthlyExpenseRatio = useMemo(
    () =>
      computeMonthlyExpenseRatio(
        monthlySummary.totalIncome,
        monthlySummary.totalExpense
      ),
    [monthlySummary]
  );

  const cashMonthlyFlow = useMemo(
    () => computeWalletMonthlyFlow(transactions, balances.cashWallet?.id),
    [transactions, balances.cashWallet]
  );

  const mobileMonthlyFlow = useMemo(
    () => computeWalletMonthlyFlow(transactions, balances.mobileWallet?.id),
    [transactions, balances.mobileWallet]
  );

  const todayTransactions = useMemo(
    () => filterTransactions(transactions, { period: 'today' }),
    [transactions]
  );

  return (
    <FinanceContext.Provider
      value={{
        wallets,
        categories,
        transactions,
        todayTransactions,
        balances,
        walletsById,
        categoriesById,
        monthlySummary,
        monthlyExpenseRatio,
        cashMonthlyFlow,
        mobileMonthlyFlow,
        loading,
        error,
        refreshData,
        createTransaction,
        updateTransaction,
        deleteTransaction,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance harus digunakan di dalam FinanceProvider.');
  }
  return ctx;
}
