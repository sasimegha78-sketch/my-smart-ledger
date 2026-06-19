import { useState, useMemo } from "react";
import { useTransactions } from "@/context/TransactionContext";
import { formatCurrency, formatDate } from "@/lib/utils";
import { getCategoryLabel, ALL_CATEGORIES, type Transaction, type TransactionType } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import TransactionForm from "@/components/TransactionForm";
import { Search, Filter, Edit2, Trash2, ArrowUpRight, ArrowDownRight, Download } from "lucide-react";
import { exportToCSV } from "@/lib/utils";
import { motion } from "framer-motion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function TransactionsPage({ onAdd }: { onAdd?: () => void }) {
  const { transactions, loading, remove } = useTransactions();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"all" | TransactionType>("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");
  const [editTx, setEditTx] = useState<Transaction | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (filterType !== "all" && t.type !== filterType) return false;
      if (filterCategory !== "all" && t.category !== filterCategory) return false;
      if (filterFrom && t.date < filterFrom) return false;
      if (filterTo && t.date > filterTo) return false;
      if (search) {
        const q = search.toLowerCase();
        if (
          !t.description.toLowerCase().includes(q) &&
          !getCategoryLabel(t.category).toLowerCase().includes(q)
        )
          return false;
      }
      return true;
    });
  }, [transactions, search, filterType, filterCategory, filterFrom, filterTo]);

  // Running balance
  const withBalance = useMemo(() => {
    // Sort asc for balance calc
    const sorted = [...filtered].sort((a, b) => a.date.localeCompare(b.date));
    let balance = 0;
    const result = sorted.map((t) => {
      balance += t.type === "income" ? t.amount : -t.amount;
      return { ...t, runningBalance: balance };
    });
    return result.reverse();
  }, [filtered]);

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await remove(deleteId);
      toast({ title: "Transaction deleted" });
    } catch {
      toast({ title: "Error", description: "Failed to delete", variant: "destructive" });
    }
    setDeleteId(null);
  };

  const handleExport = () => {
    exportToCSV(
      filtered.map((t) => ({
        Date: t.date,
        Type: t.type,
        Category: getCategoryLabel(t.category),
        Amount: t.amount,
        "Payment Mode": t.paymentMode,
        Description: t.description,
      })),
      "my-smart-ledger-transactions.csv"
    );
  };

  return (
    <div className="p-4 lg:p-6 pb-24 lg:pb-6 max-w-5xl mx-auto">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Transactions</h1>
          <p className="text-sm text-slate-500">{filtered.length} records</p>
        </div>
        <Button onClick={handleExport} variant="outline" size="sm" className="gap-1.5">
          <Download className="w-4 h-4" /> Export CSV
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 mb-4 space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search transactions..."
            className="pl-9"
          />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          <Select value={filterType} onValueChange={(v) => setFilterType(v as "all" | TransactionType)}>
            <SelectTrigger className="text-sm">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="income">Income</SelectItem>
              <SelectItem value="expense">Expense</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="text-sm">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {ALL_CATEGORIES.map((c) => (
                <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input type="date" value={filterFrom} onChange={(e) => setFilterFrom(e.target.value)} className="text-sm" placeholder="From" />
          <Input type="date" value={filterTo} onChange={(e) => setFilterTo(e.target.value)} className="text-sm" placeholder="To" />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
        {/* Desktop header */}
        <div className="hidden lg:grid grid-cols-[1fr_100px_120px_110px_110px_110px_80px] px-4 py-2.5 bg-slate-50 border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase tracking-wide gap-2">
          <span>Description / Category</span>
          <span>Date</span>
          <span>Payment</span>
          <span className="text-right">Credit</span>
          <span className="text-right">Debit</span>
          <span className="text-right">Balance</span>
          <span />
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-10 bg-slate-50 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : withBalance.length === 0 ? (
          <div className="py-16 text-center">
            <Filter className="w-10 h-10 text-slate-200 mx-auto mb-2" />
            <p className="text-slate-400 text-sm">No transactions found</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {withBalance.map((t, i) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.02 }}
              >
                {/* Desktop row */}
                <div className="hidden lg:grid grid-cols-[1fr_100px_120px_110px_110px_110px_80px] px-4 py-3 items-center gap-2 hover:bg-slate-50/50 transition-colors group">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className={`p-1.5 rounded-lg shrink-0 ${t.type === "income" ? "bg-emerald-50" : "bg-red-50"}`}>
                      {t.type === "income"
                        ? <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
                        : <ArrowDownRight className="w-3.5 h-3.5 text-red-500" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{t.description}</p>
                      <p className="text-xs text-slate-400">{getCategoryLabel(t.category)}</p>
                    </div>
                  </div>
                  <span className="text-xs text-slate-500">{formatDate(t.date)}</span>
                  <span className="text-xs text-slate-500 capitalize">{t.paymentMode.toUpperCase()}</span>
                  <span className="text-sm font-medium text-right text-emerald-600">
                    {t.type === "income" ? formatCurrency(t.amount) : "—"}
                  </span>
                  <span className="text-sm font-medium text-right text-red-500">
                    {t.type === "expense" ? formatCurrency(t.amount) : "—"}
                  </span>
                  <span className={`text-sm font-semibold text-right ${t.runningBalance >= 0 ? "text-slate-700" : "text-red-600"}`}>
                    {formatCurrency(t.runningBalance)}
                  </span>
                  <div className="flex gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => { setEditTx(t); setEditOpen(true); }}
                      className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteId(t.id)}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Mobile row */}
                <div className="lg:hidden flex items-center gap-3 px-4 py-3">
                  <div className={`p-2 rounded-xl shrink-0 ${t.type === "income" ? "bg-emerald-50" : "bg-red-50"}`}>
                    {t.type === "income"
                      ? <ArrowUpRight className="w-4 h-4 text-emerald-600" />
                      : <ArrowDownRight className="w-4 h-4 text-red-500" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{t.description}</p>
                    <p className="text-xs text-slate-400">{getCategoryLabel(t.category)} · {formatDate(t.date)}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-sm font-semibold ${t.type === "income" ? "text-emerald-600" : "text-red-500"}`}>
                      {t.type === "income" ? "+" : "-"}{formatCurrency(t.amount)}
                    </p>
                    <p className="text-xs text-slate-400">Bal: {formatCurrency(t.runningBalance)}</p>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <button onClick={() => { setEditTx(t); setEditOpen(true); }} className="p-1 text-slate-300 hover:text-blue-500">
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setDeleteId(t.id)} className="p-1 text-slate-300 hover:text-red-500">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <TransactionForm open={editOpen} onClose={() => { setEditOpen(false); setEditTx(null); }} editTransaction={editTx} />

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Transaction?</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-500 hover:bg-red-600">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
