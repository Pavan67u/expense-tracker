import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "@clerk/react";
import { MobileLayout } from "@/components/expense/MobileLayout";
import { PeriodToggle } from "@/components/expense/PeriodToggle";
import { TrendBarChart } from "@/components/expense/TrendBarChart";
import { ExpenseAreaChart } from "@/components/expense/ExpenseAreaChart";
import { ExpenseDonutChart } from "@/components/expense/ExpenseDonutChart";
import { CategoryBreakdown } from "@/components/expense/CategoryBreakdown";
import { monthlyTrend, CATEGORIES } from "@/lib/sample-data";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import type { AnalyticsResponse } from "@/lib/api";
import { ChevronLeft, BarChart3, TrendingUp, PieChart } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

type ChartView = "bar" | "area" | "donut";

const Analytics = () => {
  const [period, setPeriod] = useState<"week" | "month" | "year">("month");
  const [chartView, setChartView] = useState<ChartView>("bar");
  const navigate = useNavigate();
  const { user, isLoaded } = useUser();

  useEffect(() => {
    if (isLoaded && !user) {
      navigate("/sign-in");
    }
  }, [isLoaded, user, navigate]);

  const userId = user?.id;

  const { data: analyticsData, isLoading } = useQuery<AnalyticsResponse>({
    queryKey: ['analytics', userId, period],
    queryFn: () => (userId ? api.getAnalytics(userId, period) : Promise.resolve({} as AnalyticsResponse)),
    enabled: !!userId,
  });

  // ── Summary totals ────────────────────────────────────────────────
  const totalIncome = analyticsData?.categoryBreakdown
    ?.filter(c => c.type === 'income')
    .reduce((s, c) => s + Math.abs(Number(c.total)), 0) ?? 0;

  const totalExpense = analyticsData?.categoryBreakdown
    ?.filter(c => c.type === 'expense')
    .reduce((s, c) => s + Math.abs(Number(c.total)), 0) ?? 0;

  const netSavings = totalIncome - totalExpense;

  // ── Category breakdown (expenses only) ────────────────────────────
  const expenseCategories = analyticsData?.categoryBreakdown?.filter(c => c.type === 'expense') ?? [];
  const categoryData = expenseCategories
    .map(c => ({
      name: c.category,
      icon: CATEGORIES.find(cat => cat.name.toLowerCase() === c.category?.toLowerCase())?.icon ?? "📝",
      color: CATEGORIES.find(cat => cat.name.toLowerCase() === c.category?.toLowerCase())?.color ?? "hsl(230, 10%, 50%)",
      amount: Math.abs(Number(c.total)),
      percent: totalExpense > 0 ? Math.round((Math.abs(Number(c.total)) / totalExpense) * 100) : 0,
      count: Number(c.count),
    }))
    .sort((a, b) => b.amount - a.amount);

  // ── Trend chart ───────────────────────────────────────────────────
  const trendData = analyticsData?.monthlyTrend?.length
    ? analyticsData.monthlyTrend.map(r => ({
        month: r.month,
        income: Math.abs(Number(r.income)),
        expense: Math.abs(Number(r.expenses)),
      }))
    : monthlyTrend;

  // ── Top expenses ──────────────────────────────────────────────────
  const topExpenses = analyticsData?.topExpenses ?? [];

  return (
    <MobileLayout>
      <div className="pb-4">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 pt-4 pb-3">
          <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
            <ChevronLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground">Analytics</h1>
        </div>

        {/* Period Toggle */}
        <div className="px-4 mb-5">
          <PeriodToggle value={period} onChange={setPeriod} />
        </div>

        {/* Summary Cards */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-3 gap-2 mx-4 mb-5"
        >
          <div className="bg-income/10 rounded-xl p-3">
            <p className="text-[10px] font-semibold text-income/70 mb-1">Income</p>
            <p className="text-base font-bold text-income">
              ₹{totalIncome.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="bg-expense/10 rounded-xl p-3">
            <p className="text-[10px] font-semibold text-expense/70 mb-1">Expense</p>
            <p className="text-base font-bold text-expense">
              ₹{totalExpense.toLocaleString("en-IN")}
            </p>
          </div>
          <div className={`rounded-xl p-3 ${netSavings >= 0 ? 'bg-income/10' : 'bg-expense/10'}`}>
            <p className="text-[10px] font-semibold text-muted-foreground mb-1">Savings</p>
            <p className={`text-base font-bold ${netSavings >= 0 ? 'text-income' : 'text-expense'}`}>
              ₹{Math.abs(netSavings).toLocaleString("en-IN")}
            </p>
          </div>
        </motion.div>

        {/* Chart View Selector */}
        <div className="flex gap-1.5 mx-4 mb-4">
          {([
            { key: "bar" as ChartView, icon: BarChart3, label: "Bar" },
            { key: "area" as ChartView, icon: TrendingUp, label: "Trend" },
            { key: "donut" as ChartView, icon: PieChart, label: "Donut" },
          ]).map(({ key, icon: Icon, label }) => (
            <button
              key={key}
              onClick={() => setChartView(key)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-[11px] font-semibold transition-all ${
                chartView === key
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-accent text-muted-foreground"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Dynamic Chart Area */}
        <div className="mx-4 mb-5">
          <div className="bg-card rounded-xl border border-border/50 p-4">
            {/* Chart title + legend */}
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-foreground">
                {chartView === "donut" ? "Spending Breakdown" : "Income vs Expense"}
              </h3>
              {chartView !== "donut" && (
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-income" />
                    <span className="text-[10px] text-muted-foreground">Income</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-expense" />
                    <span className="text-[10px] text-muted-foreground">Expense</span>
                  </div>
                </div>
              )}
            </div>

            {/* Chart content with animation */}
            <AnimatePresence mode="wait">
              <motion.div
                key={chartView}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {chartView === "bar" && <TrendBarChart data={trendData} />}
                {chartView === "area" && <ExpenseAreaChart data={trendData} />}
                {chartView === "donut" && (
                  <ExpenseDonutChart data={categoryData} total={totalExpense} />
                )}
              </motion.div>
            </AnimatePresence>

            {/* Loading indicator */}
            {isLoading && (
              <div className="flex justify-center py-8">
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            )}
          </div>
        </div>

        {/* Category Breakdown List */}
        {categoryData.length > 0 && (
          <div className="mx-4 mb-5">
            <h3 className="text-sm font-bold text-foreground mb-3">Spending by Category</h3>
            <div className="bg-card rounded-xl border border-border/50 p-4">
              <CategoryBreakdown data={categoryData} />
            </div>
          </div>
        )}

        {/* Top Expenses */}
        {topExpenses.length > 0 && (
          <div className="mx-4 mb-2">
            <h3 className="text-sm font-bold text-foreground mb-3">Top Expenses</h3>
            <div className="bg-card rounded-xl border border-border/50 overflow-hidden divide-y divide-border/50">
              {topExpenses.map((t, i) => (
                <div key={`${t.title}-${i}`} className="flex items-center gap-3 px-4 py-3">
                  <div className="w-7 h-7 rounded-full bg-accent flex items-center justify-center text-xs font-bold text-muted-foreground">
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{t.title}</p>
                    <p className="text-xs text-muted-foreground">{t.category}</p>
                  </div>
                  <p className="text-sm font-bold text-expense">
                    -₹{Math.abs(Number(t.amount)).toLocaleString("en-IN")}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty state */}
        {!isLoading && totalExpense === 0 && totalIncome === 0 && (
          <div className="mx-4 mb-5 text-center py-10">
            <p className="text-4xl mb-3">📊</p>
            <p className="text-sm font-semibold text-foreground">No data yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Add some transactions to see your analytics
            </p>
          </div>
        )}
      </div>
    </MobileLayout>
  );
};

export default Analytics;
