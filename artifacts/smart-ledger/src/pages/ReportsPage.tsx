import { useMemo, useState } from "react";
import { useTransactions } from "@/context/TransactionContext";
import { formatCurrency, getMonthKey, formatMonthYear } from "@/lib/utils";
import { getCategoryLabel } from "@/lib/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line,
} from "recharts";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown } from "lucide-react";

const COLORS = ["#10b981","#3b82f6","#f59e0b","#ef4444","#8b5cf6","#06b6d4","#ec4899","#84cc16","#f97316","#6366f1"];

export default function ReportsPage() {
  const { transactions, loading } = useTransactions();
  const [selectedMonth, setSelectedMonth] = useState<string>("all");

  const months = useMemo(() => {
    const keys = new Set(transactions.map((t) => getMonthKey(t.date)));
    return Array.from(keys).sort().reverse();
  }, [transactions]);

  const years = useMemo(() => {
    const ks = new Set(transactions.map((t) => t.date.slice(0, 4)));
    return Array.from(ks).sort().reverse();
  }, [transactions]);

  const filtered = useMemo(() => {
    if (selectedMonth === "all") return transactions;
    return transactions.filter((t) => getMonthKey(t.date) === selectedMonth);
  }, [transactions, selectedMonth]);

  const monthlySummary = useMemo(() => {
    const map: Record<string, { income: number; expense: number }> = {};
    for (const t of transactions) {
      const k = getMonthKey(t.date);
      if (!map[k]) map[k] = { income: 0, expense: 0 };
      if (t.type === "income") map[k].income += t.amount;
      else map[k].expense += t.amount;
    }
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b)).slice(-12).map(([month, v]) => ({
      month: new Date(month + "-01").toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
      ...v, net: v.income - v.expense,
    }));
  }, [transactions]);

  const yearlySummary = useMemo(() => {
    const map: Record<string, { income: number; expense: number }> = {};
    for (const t of transactions) {
      const y = t.date.slice(0, 4);
      if (!map[y]) map[y] = { income: 0, expense: 0 };
      if (t.type === "income") map[y].income += t.amount;
      else map[y].expense += t.amount;
    }
    return Object.entries(map).sort().map(([year, v]) => ({ year, ...v, net: v.income - v.expense }));
  }, [transactions]);

  const categoryData = useMemo(() => {
    const map: Record<string, number> = {};
    for (const t of filtered) {
      if (t.type !== "expense") continue;
      const label = getCategoryLabel(t.category);
      map[label] = (map[label] ?? 0) + t.amount;
    }
    return Object.entries(map).sort(([, a], [, b]) => b - a).map(([name, value]) => ({ name, value }));
  }, [filtered]);

  const incomeByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const t of filtered) {
      if (t.type !== "income") continue;
      const label = getCategoryLabel(t.category);
      map[label] = (map[label] ?? 0) + t.amount;
    }
    return Object.entries(map).sort(([, a], [, b]) => b - a).map(([name, value]) => ({ name, value }));
  }, [filtered]);

  const summary = useMemo(() => {
    let income = 0, expense = 0;
    for (const t of filtered) { if (t.type === "income") income += t.amount; else expense += t.amount; }
    return { income, expense, net: income - expense };
  }, [filtered]);

  const TT = ({ active, payload, label }: { active?: boolean; payload?: { value: number; name: string; color: string }[]; label?: string }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-card border border-border rounded-xl shadow-lg p-3 text-xs">
        <p className="font-semibold text-foreground mb-1">{label}</p>
        {payload.map((p) => <p key={p.name} style={{ color: p.color }}>{p.name}: {formatCurrency(p.value)}</p>)}
      </div>
    );
  };

  if (loading) return <div className="p-6 space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-48 bg-muted rounded-2xl animate-pulse" />)}</div>;

  return (
    <div className="p-4 lg:p-6 max-w-5xl mx-auto">
      <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Reports</h1>
          <p className="text-sm text-muted-foreground">Analytics & insights</p>
        </div>
        <select value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)}
          className="border border-border rounded-xl px-3 py-2 text-sm text-foreground bg-card focus:outline-none focus:ring-2 focus:ring-emerald-400">
          <option value="all">All Time</option>
          {months.map((m) => <option key={m} value={m}>{formatMonthYear(m + "-01")}</option>)}
        </select>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        {[
          { label: "Income", value: summary.income, icon: TrendingUp, color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-900/20" },
          { label: "Expense", value: summary.expense, icon: TrendingDown, color: "text-red-500", bg: "bg-red-50 dark:bg-red-900/20" },
          { label: "Net", value: summary.net, icon: summary.net >= 0 ? TrendingUp : TrendingDown, color: summary.net >= 0 ? "text-blue-600 dark:text-blue-400" : "text-red-600", bg: "bg-blue-50 dark:bg-blue-900/20" },
        ].map(({ label, value, icon: Icon, color, bg }, i) => (
          <motion.div key={label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
            className="bg-card border border-border rounded-2xl p-3 lg:p-4">
            <div className={`w-8 h-8 ${bg} rounded-xl flex items-center justify-center mb-2`}><Icon className={`w-4 h-4 ${color}`} /></div>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={`text-base font-bold mt-0.5 ${color}`}>{formatCurrency(value)}</p>
          </motion.div>
        ))}
      </div>

      <Tabs defaultValue="monthly">
        <TabsList className="mb-4">
          <TabsTrigger value="monthly">Monthly</TabsTrigger>
          <TabsTrigger value="yearly">Yearly</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="income">Income</TabsTrigger>
        </TabsList>

        <TabsContent value="monthly" className="space-y-4">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="bg-card border border-border rounded-2xl p-4">
            <h2 className="font-semibold text-foreground text-sm mb-4">Monthly Income vs Expense</h2>
            {monthlySummary.length === 0 ? <p className="text-muted-foreground text-sm text-center py-8">No data yet</p> : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={monthlySummary} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? (v / 1000).toFixed(0) + "k" : v}`} />
                  <Tooltip content={<TT />} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" name="Expense" fill="#f87171" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-card border border-border rounded-2xl p-4">
            <h2 className="font-semibold text-foreground text-sm mb-4">Net Savings Trend</h2>
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={monthlySummary}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? (v / 1000).toFixed(0) + "k" : v}`} />
                <Tooltip content={<TT />} />
                <Line type="monotone" dataKey="net" name="Net Savings" stroke="#3b82f6" strokeWidth={2} dot={{ fill: "#3b82f6", r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </motion.div>
        </TabsContent>

        <TabsContent value="yearly">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="bg-card border border-border rounded-2xl p-4">
            <h2 className="font-semibold text-foreground text-sm mb-4">Yearly Summary</h2>
            {yearlySummary.length === 0 ? <p className="text-muted-foreground text-sm text-center py-8">No data yet</p> : (
              <>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={yearlySummary} barGap={4}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="year" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? (v / 1000).toFixed(0) + "k" : v}`} />
                    <Tooltip content={<TT />} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expense" name="Expense" fill="#f87171" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="net" name="Net" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
                <div className="mt-4 divide-y divide-border">
                  {yearlySummary.map((y) => (
                    <div key={y.year} className="flex items-center justify-between py-2.5 text-sm">
                      <span className="font-semibold text-foreground">{y.year}</span>
                      <span className="text-emerald-600 dark:text-emerald-400">↑ {formatCurrency(y.income)}</span>
                      <span className="text-red-500">↓ {formatCurrency(y.expense)}</span>
                      <span className={y.net >= 0 ? "text-blue-600 dark:text-blue-400 font-semibold" : "text-red-600 font-semibold"}>{formatCurrency(y.net)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </motion.div>
        </TabsContent>

        <TabsContent value="categories">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="bg-card border border-border rounded-2xl p-4">
            <h2 className="font-semibold text-foreground text-sm mb-4">Expense by Category</h2>
            {categoryData.length === 0 ? <p className="text-muted-foreground text-sm text-center py-8">No expense data</p> : (
              <div className="flex flex-col lg:flex-row gap-4 items-center">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={categoryData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3} dataKey="value">
                      {categoryData.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="w-full lg:w-72 space-y-2 shrink-0">
                  {categoryData.map((d, i) => {
                    const pct = summary.expense > 0 ? ((d.value / summary.expense) * 100).toFixed(1) : "0";
                    return (
                      <div key={d.name} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                        <span className="text-xs text-foreground flex-1 truncate">{d.name}</span>
                        <span className="text-xs font-medium text-muted-foreground">{pct}%</span>
                        <span className="text-xs text-muted-foreground w-20 text-right">{formatCurrency(d.value)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>
        </TabsContent>

        <TabsContent value="income">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="bg-card border border-border rounded-2xl p-4">
            <h2 className="font-semibold text-foreground text-sm mb-4">Income by Source</h2>
            {incomeByCategory.length === 0 ? <p className="text-muted-foreground text-sm text-center py-8">No income data</p> : (
              <div className="flex flex-col lg:flex-row gap-4 items-center">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={incomeByCategory} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3} dataKey="value">
                      {incomeByCategory.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="w-full lg:w-72 space-y-2 shrink-0">
                  {incomeByCategory.map((d, i) => {
                    const pct = summary.income > 0 ? ((d.value / summary.income) * 100).toFixed(1) : "0";
                    return (
                      <div key={d.name} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                        <span className="text-xs text-foreground flex-1 truncate">{d.name}</span>
                        <span className="text-xs font-medium text-muted-foreground">{pct}%</span>
                        <span className="text-xs text-muted-foreground w-20 text-right">{formatCurrency(d.value)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
