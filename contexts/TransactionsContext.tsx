import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { Category, getDatabase, Transaction } from '../utils/database';

interface TransactionsContextType {
  transactions: Transaction[];
  categories: Category[];
  loading: boolean;
  addTransaction: (transaction: Omit<Transaction, 'id' | 'created_at'>) => Promise<void>;
  updateTransaction: (id: number, transaction: Omit<Transaction, 'id' | 'created_at'>) => Promise<void>;
  deleteTransaction: (id: number) => Promise<void>;
  loadTransactions: () => Promise<void>;
  loadCategories: () => Promise<void>;
}

const TransactionsContext = createContext<TransactionsContextType | undefined>(undefined);

export const TransactionsProvider = ({ children }: { children: ReactNode }) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    await Promise.all([loadTransactions(), loadCategories()]);
  };

  const loadTransactions = async () => {
    try {
      setLoading(true);
      const db = getDatabase();
      const result = await db.getAllAsync<Transaction>(
        'SELECT * FROM transactions ORDER BY date DESC, created_at DESC'
      );
      setTransactions(result);
    } catch (error) {
      console.error('Error loading transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const db = getDatabase();
      const result = await db.getAllAsync<Category>(
        'SELECT * FROM categories ORDER BY type, name'
      );
      setCategories(result);
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  };

  const addTransaction = async (transaction: Omit<Transaction, 'id' | 'created_at'>) => {
    try {
      const db = getDatabase();
      await db.runAsync(
        'INSERT INTO transactions (type, amount, category, note, date) VALUES (?, ?, ?, ?, ?)',
        [transaction.type, transaction.amount, transaction.category, transaction.note || '', transaction.date]
      );
      await loadTransactions();
    } catch (error) {
      console.error('Error adding transaction:', error);
      throw error;
    }
  };

  const updateTransaction = async (id: number, transaction: Omit<Transaction, 'id' | 'created_at'>) => {
    try {
      const db = getDatabase();
      await db.runAsync(
        'UPDATE transactions SET type = ?, amount = ?, category = ?, note = ?, date = ? WHERE id = ?',
        [transaction.type, transaction.amount, transaction.category, transaction.note || '', transaction.date, id]
      );
      await loadTransactions();
    } catch (error) {
      console.error('Error updating transaction:', error);
      throw error;
    }
  };

  const deleteTransaction = async (id: number) => {
    try {
      const db = getDatabase();
      await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
      await loadTransactions();
    } catch (error) {
      console.error('Error deleting transaction:', error);
      throw error;
    }
  };

  return (
    <TransactionsContext.Provider
      value={{
        transactions,
        categories,
        loading,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        loadTransactions,
        loadCategories,
      }}
    >
      {children}
    </TransactionsContext.Provider>
  );
};

export const useTransactions = () => {
  const context = useContext(TransactionsContext);
  if (!context) {
    throw new Error('useTransactions must be used within TransactionsProvider');
  }
  return context;
};


