import { useState, useMemo } from "react";
import { useTransactions } from "@/context/TransactionContext";
import { formatCurrency, formatDate } from "@/lib/utils";
import { getCategoryLabel, ALL_CATEGORIES, PAYMENT_MODES, type Transaction, type TransactionType } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import TransactionForm from "@/components/TransactionForm";
import { Search, Edit2, Trash2, ArrowUpRight, ArrowDownRight, Download, FileText, RefreshCw, Filter, Paperclip } from "lucide-react";
import { exportToCSV } from "@/lib/utils";
import { exportToPDF } from "@/lib/pdf";
import { exportToExcel } from "@/lib/excel";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function TransactionsPage() {
  const { transactions, loading, remove } = useTransactions();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"all" | TransactionType>("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterPayment, setFilterPayment] = useState("all");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [editTx, setEditTx] = useState<Transaction | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (filterType !== "all" && t.type !== filterType) return false;
      if (filterCategory !== "all" && t.category !== filterCategory) return false;
      if (filterPayment !== "all" && t.paymentMode !== filterPayment) return false;
      if (filterFrom && t.date < filterFrom) return false;
      if (filterTo && t.date > filterTo) return false;
      if (minAmount && t.amount < Number(minAmount)) return false;
      if (maxAmount && t.amount > Number(maxAmount)) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!t.description.toLowerCase().includes(q) && !getCategoryLabel(t.category).toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [transactions, search, filterType, filterCategory, filterPayment, filterFrom, filterTo, minAmount, maxAmount]);

  const withBalance = useMemo(() => {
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
    try { await remove(deleteId); toast({ title: "Deleted" }); }
    catch { toast({ title: "Error", variant: "destructive" }); }
    setDeleteId(null);
  };

  const csvData = filtered.map((t) => ({
    Date: t.date, Type: t.type, Description: t.description,
    Category: getCategoryLabel(t.category), Amount: t.amount,
    "Payment Mode": t.paymentMode, Currency: t.currency ?? "INR",
    Recurring: t.isRecurring ? t.recurringFrequency ?? "yes" : "no",
  }));

  const hasActiveFilter = filterType !== "all" || filterCategory !== "all" || filterPayment !== "all" || filterFrom || filterTo || minAmount || maxAmount;

  return (
    <div className="p-4 lg:p-6 max-w-5xl mx-auto">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Transactions</h1>
          <p className="text-sm text-muted-foreground">{filtered.length} of {transactions.length} records</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setShowFilters((f) => !f)} variant="outline" size="sm"
            className={hasActiveFilter ? "border-emerald-500 text-emerald-600" : ""}>
            <Filter className="w-4 h-4 mr-1" />{hasActiveFilter ? "Filtered" : "Filter"}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm"><Download className="w-4 h-4 mr-1" />Export</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => exportToCSV(csvData, "transactions.csv")}>
                <Download className="w-4 h-4 mr-2" /> CSV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportToExcel(filtered)}>
                <FileText className="w-4 h-4 mr-2" /> Excel (.xlsx)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportToPDF(filtered)}>
                <FileText className="w-4 h-4 mr-2" /> PDF
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Search */}
      <div className="bg-card border border-border rounded-2xl p-4 mb-4 space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by description or category..." className="pl-9" />
        </div>

        <AnimatePresence>
          {showFilters && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 pt-1">
                <Select value={filterType} onValueChange={(v) => setFilterType(v as "all" | TransactionType)}>
                  <SelectTrigger className="text-sm"><SelectValue placeholder="Type" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="income">Income</SelectItem>
                    <SelectItem value="expense">Expense</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger className="text-sm"><SelectValue placeholder="Category" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {ALL_CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={filterPayment} onValueChange={setFilterPayment}>
                  <SelectTrigger className="text-sm"><SelectValue placeholder="Payment" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Modes</SelectItem>
                    {PAYMENT_MODES.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input type="date" value={filterFrom} onChange={(e) => setFilterFrom(e.target.value)} className="text-sm" placeholder="From date" />
                <Input type="date" value={filterTo} onChange={(e) => setFilterTo(e.target.value)} className="text-sm" placeholder="To date" />
                <div className="flex gap-1">
                  <Input type="number" value={minAmount} onChange={(e) => setMinAmount(e.target.value)} className="text-sm" placeholder="Min ₹" />
                  <Input type="number" value={maxAmount} onChange={(e) => setMaxAmount(e.target.value)} className="text-sm" placeholder="Max ₹" />
                </div>
              </div>
              {hasActiveFilter && (
                <button onClick={() => { setFilterType("all"); setFilterCategory("all"); setFilterPayment("all"); setFilterFrom(""); setFilterTo(""); setMinAmount(""); setMaxAmount(""); }}
                  className="text-xs text-red-500 hover:underline mt-2">Clear all filters</button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="hidden lg:grid grid-cols-[1fr_100px_120px_110px_110px_110px_80px] px-4 py-2.5 bg-muted/50 border-b border-border text-xs font-semibold text-muted-foreground uppercase tracking-wide gap-2">
          <span>Description</span><span>Date</span><span>Payment</span>
          <span className="text-right">Credit</span><span className="text-right">Debit</span>
          <span className="text-right">Balance</span><span />
        </div>

        {loading ? (
          <div className="p-6 space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="h-10 bg-muted rounded-lg animate-pulse" />)}</div>
        ) : withBalance.length === 0 ? (
          <div className="py-16 text-center">
            <Search className="w-10 h-10 text-muted mx-auto mb-2" />
            <p className="text-muted-foreground text-sm">No transactions found</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {withBalance.map((t, i) => (
              <motion.div key={t.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.015 }}>
                {/* Desktop */}
                <div className="hidden lg:grid grid-cols-[1fr_100px_120px_110px_110px_110px_80px] px-4 py-3 items-center gap-2 hover:bg-muted/30 transition-colors group">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className={`p-1.5 rounded-lg shrink-0 ${t.type === "income" ? "bg-emerald-50 dark:bg-emerald-900/20" : "bg-red-50 dark:bg-red-900/20"}`}>
                      {t.type === "income" ? <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <ArrowDownRight className="w-3.5 h-3.5 text-red-500" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-medium text-foreground truncate">{t.description}</p>
                        {t.isRecurring && <RefreshCw className="w-3 h-3 text-blue-500 shrink-0" />}
                        {t.receiptUrl && <Paperclip className="w-3 h-3 text-slate-400 shrink-0" />}
                      </div>
                      <p className="text-xs text-muted-foreground">{getCategoryLabel(t.category)}</p>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">{formatDate(t.date)}</span>
                  <span className="text-xs text-muted-foreground uppercase">{t.paymentMode}</span>
                  <span className="text-sm font-medium text-right text-emerald-600 dark:text-emerald-400">{t.type === "income" ? formatCurrency(t.amount) : "—"}</span>
                  <span className="text-sm font-medium text-right text-red-500">{t.type === "expense" ? formatCurrency(t.amount) : "—"}</span>
                  <span className={`text-sm font-semibold text-right ${t.runningBalance >= 0 ? "text-foreground" : "text-red-600"}`}>{formatCurrency(t.runningBalance)}</span>
                  <div className="flex gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => { setEditTx(t); setEditOpen(true); }} className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 text-muted-foreground hover:text-blue-600 transition-colors">
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setDeleteId(t.id)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-muted-foreground hover:text-red-500 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Mobile */}
                <div className="lg:hidden flex items-center gap-3 px-4 py-3">
                  <div className={`p-2 rounded-xl shrink-0 ${t.type === "income" ? "bg-emerald-50 dark:bg-emerald-900/20" : "bg-red-50 dark:bg-red-900/20"}`}>
                    {t.type === "income" ? <ArrowUpRight className="w-4 h-4 text-emerald-600" /> : <ArrowDownRight className="w-4 h-4 text-red-500" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <p className="text-sm font-medium text-foreground truncate">{t.description}</p>
                      {t.isRecurring && <RefreshCw className="w-3 h-3 text-blue-500 shrink-0" />}
                    </div>
                    <p className="text-xs text-muted-foreground">{getCategoryLabel(t.category)} · {formatDate(t.date)}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-sm font-semibold ${t.type === "income" ? "text-emerald-600" : "text-red-500"}`}>
                      {t.type === "income" ? "+" : "-"}{formatCurrency(t.amount)}
                    </p>
                    <p className="text-xs text-muted-foreground">Bal: {formatCurrency(t.runningBalance)}</p>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <button onClick={() => { setEditTx(t); setEditOpen(true); }} className="p-1 text-muted-foreground hover:text-blue-500"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button onClick={() => setDeleteId(t.id)} className="p-1 text-muted-foreground hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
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
          <AlertDialogHeader><AlertDialogTitle>Delete Transaction?</AlertDialogTitle><AlertDialogDescription>This cannot be undone.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-500 hover:bg-red-600">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
