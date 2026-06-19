import { useMemo } from "react";
import { useTransactions } from "@/context/TransactionContext";
import { formatCurrency, getCurrentMonthKey, getMonthKey } from "@/lib/utils";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Wallet, Calendar, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { getCategoryLabel } from "@/lib/types";
import { formatDate } from "@/lib/utils";

const card = {
  hidden: { opacity: 0, y: 16 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.07, duration: 0.35 } }),
};

export default function DashboardPage() {
  const { transactions, loading } = useTransactions();

  const stats = useMemo(() => {
    const currentMonth = getCurrentMonthKey();
    let totalIncome = 0;
    let totalExpense = 0;
    let monthExpense = 0;

    for (const t of transactions) {
      if (t.type === "income") totalIncome += t.amount;
      else totalExpense += t.amount;

      if (getMonthKey(t.date) === currentMonth && t.type === "expense") {
        monthExpense += t.amount;
      }
    }

    return {
      balance: totalIncome - totalExpense,
      totalIncome,
      totalExpense,
      monthExpense,
    };
  }, [transactions]);

  const recent = transactions.slice(0, 5);

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-24 bg-slate-100 rounded-2xl animate-pulse" />
        ))}
      </div>
    );
  }

  const summaryCards = [
    {
      label: "Current Balance",
      value: stats.balance,
      icon: Wallet,
      color: "from-emerald-500 to-emerald-600",
      iconBg: "bg-emerald-400/30",
      textColor: "text-white",
      featured: true,
    },
    {
      label: "Total Income",
      value: stats.totalIncome,
      icon: TrendingUp,
      color: "from-blue-50 to-blue-50",
      iconBg: "bg-blue-100",
      textColor: "text-blue-600",
      featured: false,
    },
    {
      label: "Total Expense",
      value: stats.totalExpense,
      icon: TrendingDown,
      color: "from-red-50 to-red-50",
      iconBg: "bg-red-100",
      textColor: "text-red-600",
      featured: false,
    },
    {
      label: "This Month",
      value: stats.monthExpense,
      icon: Calendar,
      color: "from-amber-50 to-amber-50",
      iconBg: "bg-amber-100",
      textColor: "text-amber-600",
      featured: false,
    },
  ];

  return (
    <div className="p-4 lg:p-6 pb-20 lg:pb-6 max-w-4xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <h1 className="text-xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500">Your financial overview</p>
      </motion.div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {summaryCards.map((card, i) => (
          <motion.div
            key={card.label}
            custom={i}
            variants={{
              hidden: { opacity: 0, y: 16 },
              show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.07, duration: 0.35 } }),
            }}
            initial="hidden"
            animate="show"
            className={`rounded-2xl p-4 bg-gradient-to-br ${card.color} ${card.featured ? "col-span-2 lg:col-span-1" : ""} ${card.featured ? "shadow-emerald-200 shadow-lg" : "border border-slate-100"}`}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className={`text-xs font-medium ${card.featured ? "text-emerald-100" : "text-slate-500"}`}>
                  {card.label}
                </p>
                <p className={`text-xl font-bold mt-1 ${card.featured ? "text-white" : card.textColor}`}>
                  {formatCurrency(card.value)}
                </p>
              </div>
              <div className={`p-2 rounded-xl ${card.iconBg}`}>
                <card.icon className={`w-4 h-4 ${card.featured ? "text-white" : card.textColor}`} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Recent transactions */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white rounded-2xl border border-slate-100 overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-slate-50 flex items-center justify-between">
          <h2 className="font-semibold text-slate-800 text-sm">Recent Transactions</h2>
          <span className="text-xs text-slate-400">{transactions.length} total</span>
        </div>

        {recent.length === 0 ? (
          <div className="py-12 text-center">
            <Wallet className="w-10 h-10 text-slate-200 mx-auto mb-2" />
            <p className="text-slate-400 text-sm">No transactions yet</p>
            <p className="text-slate-300 text-xs mt-1">Add your first transaction to get started</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {recent.map((t, i) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.35 + i * 0.05 }}
                className="flex items-center gap-3 px-4 py-3"
              >
                <div className={`p-2 rounded-xl ${t.type === "income" ? "bg-emerald-50" : "bg-red-50"}`}>
                  {t.type === "income"
                    ? <ArrowUpRight className="w-4 h-4 text-emerald-600" />
                    : <ArrowDownRight className="w-4 h-4 text-red-500" />
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">{t.description}</p>
                  <p className="text-xs text-slate-400">{getCategoryLabel(t.category)} · {formatDate(t.date)}</p>
                </div>
                <p className={`text-sm font-semibold ${t.type === "income" ? "text-emerald-600" : "text-red-500"}`}>
                  {t.type === "income" ? "+" : "-"}{formatCurrency(t.amount)}
                </p>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
