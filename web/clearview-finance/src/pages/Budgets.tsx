import { MobileLayout } from "@/components/expense/MobileLayout";
import { sampleBudgets, CATEGORIES } from "@/lib/sample-data";
import { getBudgetStatus } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, Plus } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

const Budgets = () => {
  const navigate = useNavigate();
  const userId = '2';

  const { data: budgetRows } = useQuery({
    queryKey: ['budgetStatus', userId],
    queryFn: () => getBudgetStatus(userId, 'monthly'),
  });

  // If backend returns data use it, otherwise fall back to sample
  const budgets = budgetRows && budgetRows.length > 0
    ? budgetRows.map((b: any) => ({
        id: b.id,
        name: b.category,
        category: b.category,
        limit: Number(b.budget_amount),
        spent: Math.abs(Number(b.spent_amount)),
      }))
    : sampleBudgets;

  const totalLimit = budgets.reduce((s, b) => s + b.limit, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const totalPct = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;

  return (
    <MobileLayout>
      <div className="pb-4">
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/")} className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
              <ChevronLeft className="w-5 h-5 text-foreground" />
            </button>
            <h1 className="text-lg font-bold text-foreground">Budgets</h1>
          </div>
          <button className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <Plus className="w-5 h-5 text-primary-foreground" />
          </button>
        </div>

        {/* Summary */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-4 mb-5 bg-card rounded-xl border border-border/50 p-4">
          <p className="text-xs text-muted-foreground font-medium mb-1">Total Budget Used</p>
          <div className="flex items-end gap-2 mb-3">
            <span className="text-2xl font-bold text-foreground">₹{totalSpent.toLocaleString("en-IN")}</span>
            <span className="text-sm text-muted-foreground mb-0.5">/ ₹{totalLimit.toLocaleString("en-IN")}</span>
          </div>
          <div className="h-2 rounded-full bg-accent overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(totalPct, 100)}%` }}
              transition={{ duration: 0.6 }}
              className="h-full rounded-full bg-primary"
            />
          </div>
        </motion.div>

        {/* Budget List */}
        <div className="mx-4 space-y-3">
          {budgets.map((budget, i) => {
            const percent = budget.limit > 0 ? Math.round((budget.spent / budget.limit) * 100) : 0;
            const isOverBudget = percent >= 90;
            const cat = CATEGORIES.find(c => c.name === budget.category);

            return (
              <motion.div
                key={budget.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className="bg-card rounded-xl border border-border/50 p-4"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-lg">
                    {cat?.icon ?? "📝"}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-foreground">{budget.name}</p>
                    <p className="text-xs text-muted-foreground">{budget.category}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-foreground">₹{budget.spent.toLocaleString("en-IN")}</p>
                    <p className="text-[10px] text-muted-foreground">of ₹{budget.limit.toLocaleString("en-IN")}</p>
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-accent overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(percent, 100)}%` }}
                    transition={{ duration: 0.5, delay: i * 0.1 }}
                    className={`h-full rounded-full ${isOverBudget ? "bg-expense" : "bg-primary"}`}
                  />
                </div>
                <div className="flex justify-between mt-1.5">
                  <span className={`text-[10px] font-semibold ${isOverBudget ? "text-expense" : "text-muted-foreground"}`}>
                    {percent}% used
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    ₹{(budget.limit - budget.spent).toLocaleString("en-IN")} left
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </MobileLayout>
  );
};

export default Budgets;
