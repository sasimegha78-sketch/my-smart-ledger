import { useMemo } from "react";
import { useTransactions } from "@/context/TransactionContext";
import { formatCurrency, getCurrentMonthKey, getMonthKey, formatDate } from "@/lib/utils";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Wallet, Calendar, ArrowUpRight, ArrowDownRight, RefreshCw } from "lucide-react";
import { getCategoryLabel } from "@/lib/types";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Legend,
} from "recharts";

export default function DashboardPage() {
  const { transactions, loading } = useTransactions();

  const stats = useMemo(() => {
    const currentMonth = getCurrentMonthKey();
    let totalIncome = 0, totalExpense = 0, monthExpense = 0, monthIncome = 0;
    for (const t of transactions) {
      if (t.type === "income") totalIncome += t.amount;
      else totalExpense += t.amount;
      if (getMonthKey(t.date) === currentMonth) {
        if (t.type === "expense") monthExpense += t.amount;
        else monthIncome += t.amount;
      }
    }
    return { balance: totalIncome - totalExpense, totalIncome, totalExpense, monthExpense, monthIncome };
  }, [transactions]);

  // Monthly trend for last 6 months
  const monthlyTrend = useMemo(() => {
    const map: Record<string, { income: number; expense: number }> = {};
    for (const t of transactions) {
      const k = getMonthKey(t.date);
      if (!map[k]) map[k] = { income: 0, expense: 0 };
      if (t.type === "income") map[k].income += t.amount;
      else map[k].expense += t.amount;
    }
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, vals]) => ({
        month: new Date(month + "-01").toLocaleDateString("en-IN", { month: "short" }),
        ...vals,
        net: vals.income - vals.expense,
      }));
  }, [transactions]);

  const recent = transactions.slice(0, 6);
  const recurring = transactions.filter((t) => t.isRecurring).slice(0, 3);

  const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: { value: number; name: string; color: string }[]; label?: string }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-card border border-border rounded-xl shadow-lg p-3 text-xs">
        <p className="font-semibold text-foreground mb-1">{label}</p>
        {payload.map((p) => (
          <p key={p.name} style={{ color: p.color }}>{p.name}: {formatCurrency(p.value)}</p>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        {[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-muted rounded-2xl animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 max-w-5xl mx-auto space-y-5">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Your financial overview</p>
      </motion.div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Balance", value: stats.balance, icon: Wallet, gradient: "from-emerald-500 to-emerald-600", featured: true },
          { label: "Total Income", value: stats.totalIncome, icon: TrendingUp, color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-900/20", featured: false },
          { label: "Total Expense", value: stats.totalExpense, icon: TrendingDown, color: "text-red-500", bg: "bg-red-50 dark:bg-red-900/20", featured: false },
          { label: "This Month", value: stats.monthExpense, icon: Calendar, color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/20", featured: false },
        ].map((card, i) => (
          <motion.div key={card.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
            className={`rounded-2xl p-4 ${card.featured
              ? "bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-lg shadow-emerald-200 dark:shadow-emerald-900/30 col-span-2 lg:col-span-1"
              : "bg-card border border-border"
            }`}>
            <div className="flex items-start justify-between">
              <div>
                <p className={`text-xs font-medium ${card.featured ? "text-emerald-100" : "text-muted-foreground"}`}>{card.label}</p>
                <p className={`text-xl font-bold mt-1 ${card.featured ? "text-white" : card.color}`}>{formatCurrency(card.value)}</p>
              </div>
              <div className={`p-2 rounded-xl ${card.featured ? "bg-emerald-400/30" : card.bg}`}>
                <card.icon className={`w-4 h-4 ${card.featured ? "text-white" : card.color}`} />
              </div>
            </div>
            {card.featured && (
              <div className="mt-2 flex gap-3 text-xs text-emerald-100">
                <span>↑ {formatCurrency(stats.monthIncome)} in</span>
                <span>↓ {formatCurrency(stats.monthExpense)} out</span>
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Income vs Expense Trend */}
      {monthlyTrend.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
          className="bg-card border border-border rounded-2xl p-4">
          <h2 className="font-semibold text-foreground text-sm mb-4">6-Month Trend</h2>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={monthlyTrend} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? (v / 1000).toFixed(0) + "k" : v}`} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="income" name="Income" fill="#10b981" radius={[3, 3, 0, 0]} />
              <Bar dataKey="expense" name="Expense" fill="#f87171" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      )}

      {/* Net flow area chart */}
      {monthlyTrend.length > 1 && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="bg-card border border-border rounded-2xl p-4">
          <h2 className="font-semibold text-foreground text-sm mb-4">Net Savings Trend</h2>
          <ResponsiveContainer width="100%" height={130}>
            <AreaChart data={monthlyTrend}>
              <defs>
                <linearGradient id="netGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? (v / 1000).toFixed(0) + "k" : v}`} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="net" name="Net" stroke="#10b981" strokeWidth={2} fill="url(#netGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>
      )}

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Recent transactions */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
          className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h2 className="font-semibold text-foreground text-sm">Recent Transactions</h2>
            <span className="text-xs text-muted-foreground">{transactions.length} total</span>
          </div>
          {recent.length === 0 ? (
            <div className="py-10 text-center">
              <Wallet className="w-8 h-8 text-muted mx-auto mb-2" />
              <p className="text-muted-foreground text-sm">No transactions yet</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {recent.map((t, i) => (
                <motion.div key={t.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 + i * 0.04 }}
                  className="flex items-center gap-3 px-4 py-2.5">
                  <div className={`p-1.5 rounded-lg ${t.type === "income" ? "bg-emerald-50 dark:bg-emerald-900/20" : "bg-red-50 dark:bg-red-900/20"}`}>
                    {t.type === "income"
                      ? <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      : <ArrowDownRight className="w-3.5 h-3.5 text-red-500" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{t.description}</p>
                    <p className="text-xs text-muted-foreground">{getCategoryLabel(t.category)} · {formatDate(t.date)}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-sm font-semibold ${t.type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"}`}>
                      {t.type === "income" ? "+" : "-"}{formatCurrency(t.amount)}
                    </p>
                    {t.isRecurring && <span className="text-[10px] text-blue-500 flex items-center justify-end gap-0.5"><RefreshCw className="w-2.5 h-2.5" />{t.recurringFrequency}</span>}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Recurring transactions */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border">
            <h2 className="font-semibold text-foreground text-sm flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-blue-500" /> Recurring Transactions
            </h2>
          </div>
          {recurring.length === 0 ? (
            <div className="py-10 text-center">
              <RefreshCw className="w-8 h-8 text-muted mx-auto mb-2" />
              <p className="text-muted-foreground text-sm">No recurring transactions</p>
              <p className="text-muted-foreground text-xs mt-1">Mark transactions as recurring when adding</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {recurring.map((t) => (
                <div key={t.id} className="flex items-center gap-3 px-4 py-2.5">
                  <div className={`p-1.5 rounded-lg ${t.type === "income" ? "bg-emerald-50 dark:bg-emerald-900/20" : "bg-red-50 dark:bg-red-900/20"}`}>
                    <RefreshCw className={`w-3.5 h-3.5 ${t.type === "income" ? "text-emerald-600" : "text-red-500"}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{t.description}</p>
                    <p className="text-xs text-muted-foreground capitalize">{t.recurringFrequency} · {getCategoryLabel(t.category)}</p>
                  </div>
                  <p className={`text-sm font-semibold ${t.type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"}`}>
                    {t.type === "income" ? "+" : "-"}{formatCurrency(t.amount)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
