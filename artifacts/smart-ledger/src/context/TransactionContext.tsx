import { createContext, useContext, useEffect, useState, useCallback } from "react";
import type { Transaction, TransactionInput } from "@/lib/types";
import {
  getTransactions,
  addTransaction,
  updateTransaction,
  deleteTransaction,
} from "@/lib/firestore";
import { useAuth } from "./AuthContext";

interface TransactionContextType {
  transactions: Transaction[];
  loading: boolean;
  refresh: () => Promise<void>;
  add: (input: TransactionInput) => Promise<void>;
  update: (id: string, input: Partial<TransactionInput>) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

const TransactionContext = createContext<TransactionContextType>({
  transactions: [],
  loading: true,
  refresh: async () => {},
  add: async () => {},
  update: async () => {},
  remove: async () => {},
});

export function TransactionProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await getTransactions(user.uid);
      setTransactions(data);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      refresh();
    } else {
      setTransactions([]);
      setLoading(false);
    }
  }, [user, refresh]);

  const add = async (input: TransactionInput) => {
    if (!user) return;
    const tx = await addTransaction(user.uid, input);
    setTransactions((prev) => [tx, ...prev]);
  };

  const update = async (id: string, input: Partial<TransactionInput>) => {
    if (!user) return;
    await updateTransaction(user.uid, id, input);
    setTransactions((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...input } : t))
    );
  };

  const remove = async (id: string) => {
    if (!user) return;
    await deleteTransaction(user.uid, id);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <TransactionContext.Provider value={{ transactions, loading, refresh, add, update, remove }}>
      {children}
    </TransactionContext.Provider>
  );
}

export function useTransactions() {
  return useContext(TransactionContext);
}
