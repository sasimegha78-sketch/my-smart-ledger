import { useMemo } from "react";
import { useTransactions } from "@/context/TransactionContext";
import { formatCurrency, getCurrentMonthKey, getMonthKey } from "@/lib/utils";
import { getCategoryLabel } from "@/lib/types";
import { motion } from "framer-motion";
import { Sparkles, AlertTriangle, TrendingDown, TrendingUp, Lightbulb, Target, PiggyBank, ArrowUpRight } from "lucide-react";

interface Insight {
  type: "warning" | "success" | "tip" | "info";
  title: string;
  description: string;
  value?: string;
  icon: React.ElementType;
}

export default function InsightsPage() {
  const { transactions, loading } = useTransactions();

  const analysis = useMemo(() => {
    const currentMonth = getCurrentMonthKey();
    const prevMonth = (() => {
      const [y, m] = currentMonth.split("-").map(Number);
      const d = new Date(y, m - 2, 1);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    })();

    let curIncome = 0, curExpense = 0, prevIncome = 0, prevExpense = 0;
    const categorySpend: Record<string, number> = {};
    const dayOfWeekSpend: number[] = Array(7).fill(0);
    let totalIncome = 0, totalExpense = 0;

    for (const t of transactions) {
      const mk = getMonthKey(t.date);
      if (t.type === "income") { totalIncome += t.amount; if (mk === currentMonth) curIncome += t.amount; if (mk === prevMonth) prevIncome += t.amount; }
      else { totalExpense += t.amount; if (mk === currentMonth) curExpense += t.amount; if (mk === prevMonth) prevExpense += t.amount; categorySpend[t.category] = (categorySpend[t.category] ?? 0) + t.amount; dayOfWeekSpend[new Date(t.date).getDay()] += t.amount; }
    }

    const topCategory = Object.entries(categorySpend).sort(([, a], [, b]) => b - a)[0];
    const expenseChange = prevExpense > 0 ? ((curExpense - prevExpense) / prevExpense) * 100 : 0;
    const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;
    const avgMonthlyExpense = (() => {
      const months = new Set(transactions.map((t) => getMonthKey(t.date)));
      return months.size > 0 ? totalExpense / months.size : 0;
    })();

    const insights: Insight[] = [];

    // Current month vs previous
    if (expenseChange > 20) {
      insights.push({ type: "warning", title: "Overspending Alert", description: `Your expenses this month are ${expenseChange.toFixed(0)}% higher than last month. You've spent ${formatCurrency(curExpense)} vs ${formatCurrency(prevExpense)} last month.`, value: `+${expenseChange.toFixed(0)}%`, icon: AlertTriangle });
    } else if (expenseChange < -10) {
      insights.push({ type: "success", title: "Great Savings!", description: `Your expenses dropped by ${Math.abs(expenseChange).toFixed(0)}% compared to last month. Keep it up!`, value: `${expenseChange.toFixed(0)}%`, icon: TrendingDown });
    }

    // Savings rate
    if (savingsRate >= 30) {
      insights.push({ type: "success", title: "Excellent Savings Rate", description: `You're saving ${savingsRate.toFixed(1)}% of your income. Financial experts recommend 20%+. You're doing great!`, value: `${savingsRate.toFixed(1)}%`, icon: PiggyBank });
    } else if (savingsRate > 0 && savingsRate < 10) {
      insights.push({ type: "warning", title: "Low Savings Rate", description: `You're only saving ${savingsRate.toFixed(1)}% of your income. Try to target at least 20% by reducing discretionary spending.`, value: `${savingsRate.toFixed(1)}%`, icon: Target });
    } else if (savingsRate <= 0 && totalIncome > 0) {
      insights.push({ type: "warning", title: "Spending More Than Earning", description: `Your expenses exceed income. You've spent ${formatCurrency(totalExpense - totalIncome)} more than you've earned. Review your budget.`, icon: AlertTriangle });
    }

    // Top category
    if (topCategory) {
      const pct = totalExpense > 0 ? ((topCategory[1] / totalExpense) * 100).toFixed(0) : "0";
      insights.push({ type: "info", title: "Top Spending Category", description: `${getCategoryLabel(topCategory[0])} accounts for ${pct}% of your total expenses (${formatCurrency(topCategory[1])}). This is your biggest cost center.`, value: `${pct}%`, icon: TrendingUp });
    }

    // Weekend vs weekday
    const weekendSpend = dayOfWeekSpend[0] + dayOfWeekSpend[6];
    const weekdaySpend = dayOfWeekSpend.slice(1, 6).reduce((a, b) => a + b, 0);
    if (weekendSpend > weekdaySpend * 0.5) {
      insights.push({ type: "tip", title: "High Weekend Spending", description: `You spend more on weekends. Weekend spending is ${formatCurrency(weekendSpend)} vs ${formatCurrency(weekdaySpend)} on weekdays. Plan your weekend outings to control costs.`, icon: Lightbulb });
    }

    // Current month surplus
    if (curIncome > 0) {
      const monthlySurplus = curIncome - curExpense;
      if (monthlySurplus > 0) {
        insights.push({ type: "tip", title: "This Month's Surplus", description: `You have ${formatCurrency(monthlySurplus)} left this month. Consider investing ${formatCurrency(monthlySurplus * 0.5)} in mutual funds or FDs for better returns.`, value: formatCurrency(monthlySurplus), icon: Lightbulb });
      }
    }

    // Avg monthly expense
    if (avgMonthlyExpense > 0) {
      insights.push({ type: "info", title: "Average Monthly Expense", description: `Your average monthly spend is ${formatCurrency(avgMonthlyExpense)}. Use this to plan your monthly budget and set spending limits.`, value: formatCurrency(avgMonthlyExpense), icon: Target });
    }

    // Emergency fund suggestion
    if (avgMonthlyExpense > 0) {
      const emergencyFund = avgMonthlyExpense * 6;
      insights.push({ type: "tip", title: "Emergency Fund Target", description: `Financial advisors recommend 6 months of expenses as emergency fund. Your target: ${formatCurrency(emergencyFund)}. Start with ${formatCurrency(avgMonthlyExpense * 0.1)}/month.`, value: formatCurrency(emergencyFund), icon: PiggyBank });
    }

    if (insights.length === 0) {
      insights.push({ type: "info", title: "Add More Transactions", description: "Add at least a few months of transactions to unlock personalized AI insights and spending analysis.", icon: Sparkles });
    }

    return { insights, curIncome, curExpense, savingsRate, topCategory, totalIncome, totalExpense };
  }, [transactions]);

  const colorMap = {
    warning: "border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/10",
    success: "border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/10",
    tip: "border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/10",
    info: "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/30",
  };
  const iconColorMap = {
    warning: "text-amber-500", success: "text-emerald-500", tip: "text-blue-500", info: "text-slate-500",
  };

  if (loading) return <div className="p-6 space-y-4">{[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-muted rounded-2xl animate-pulse" />)}</div>;

  return (
    <div className="p-4 lg:p-6 max-w-3xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-violet-100 dark:bg-violet-900/30 rounded-xl">
            <Sparkles className="w-5 h-5 text-violet-600 dark:text-violet-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">AI Insights</h1>
            <p className="text-sm text-muted-foreground">Rule-based spending analysis</p>
          </div>
        </div>
      </motion.div>

      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {[
          { label: "This Month Income", value: formatCurrency(analysis.curIncome), icon: ArrowUpRight, color: "text-emerald-600 dark:text-emerald-400" },
          { label: "This Month Spend", value: formatCurrency(analysis.curExpense), icon: TrendingDown, color: "text-red-500" },
          { label: "Savings Rate", value: `${analysis.savingsRate.toFixed(1)}%`, icon: PiggyBank, color: analysis.savingsRate >= 20 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-500" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-card border border-border rounded-2xl p-3 text-center">
            <Icon className={`w-4 h-4 ${color} mx-auto mb-1`} />
            <p className={`text-base font-bold ${color}`}>{value}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        {analysis.insights.map((insight, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
            className={`rounded-2xl border p-4 ${colorMap[insight.type]}`}>
            <div className="flex items-start gap-3">
              <div className="mt-0.5 shrink-0">
                <insight.icon className={`w-5 h-5 ${iconColorMap[insight.type]}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-foreground text-sm">{insight.title}</h3>
                  {insight.value && (
                    <span className={`text-sm font-bold shrink-0 ${iconColorMap[insight.type]}`}>{insight.value}</span>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mt-1">{insight.description}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <p className="text-center text-xs text-muted-foreground mt-6 p-4 bg-muted/50 rounded-2xl">
        💡 Insights are generated using rule-based analysis of your transaction patterns. No data leaves your device or Firebase — all computation is done locally.
      </p>
    </div>
  );
}
