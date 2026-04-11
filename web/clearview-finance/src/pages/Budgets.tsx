import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "@clerk/react";
import { MobileLayout } from "@/components/expense/MobileLayout";
import { sampleBudgets, CATEGORIES } from "@/lib/sample-data";
import { getBudgetStatus, createBudget, deleteBudget } from "@/lib/api";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, Plus, X, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const Budgets = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isLoaded } = useUser();
  const [showForm, setShowForm] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isLoaded && !user) {
      navigate("/sign-in");
    }
  }, [isLoaded, user, navigate]);

  const userId = user?.id;

  const { data: budgetRows } = useQuery({
    queryKey: ['budgetStatus', userId],
    queryFn: () => (userId ? getBudgetStatus(userId, 'monthly') : Promise.resolve([])),
    enabled: !!userId,
  });

  const createMutation = useMutation({
    mutationFn: () => (userId ? createBudget({ category: newCategory, amount: Number(newAmount), period: "monthly" }) : Promise.resolve({})),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgetStatus'] });
      setShowForm(false);
      setNewCategory("");
      setNewAmount("");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => (userId ? deleteBudget(id) : Promise.resolve({})),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['budgetStatus'] }),
  });

  const budgets = budgetRows && budgetRows.length > 0
    ? budgetRows.map((b: any) => ({
        id: String(b.id),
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
          <button onClick={() => setShowForm(true)} className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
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
                  <div className="text-right flex items-center gap-2">
                    <div>
                      <p className="text-sm font-bold text-foreground">₹{budget.spent.toLocaleString("en-IN")}</p>
                      <p className="text-[10px] text-muted-foreground">of ₹{budget.limit.toLocaleString("en-IN")}</p>
                    </div>
                    <button onClick={() => deleteMutation.mutate(budget.id)} className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center">
                      <Trash2 className="w-3 h-3 text-muted-foreground" />
                    </button>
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

        {/* Create Budget Modal */}
        <AnimatePresence>
          {showForm && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
              <motion.div initial={{ y: 300 }} animate={{ y: 0 }} exit={{ y: 300 }} className="w-full max-w-[430px] bg-card rounded-t-3xl p-5 space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-base font-bold text-foreground">New Budget</h2>
                  <button onClick={() => { setShowForm(false); setNewCategory(""); setNewAmount(""); }}>
                    <X className="w-5 h-5 text-muted-foreground" />
                  </button>
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">Category</label>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.filter(c => !["Salary", "Freelance", "Investment"].includes(c.name)).map((cat) => (
                      <button key={cat.name} onClick={() => setNewCategory(cat.name)} className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${newCategory === cat.name ? "bg-primary text-primary-foreground shadow-sm" : "bg-accent text-muted-foreground"}`}>
                        <span>{cat.icon}</span>
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>
                <input type="number" value={newAmount} onChange={(e) => setNewAmount(e.target.value)} placeholder="Monthly limit (₹)" className="w-full bg-accent rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none" />
                <motion.button whileTap={{ scale: 0.97 }} disabled={saving || !newCategory || !newAmount} onClick={() => { setSaving(true); createMutation.mutate(); setSaving(false); }} className="w-full py-4 rounded-2xl bg-primary text-primary-foreground text-base font-bold shadow-lg disabled:opacity-50">
                  {saving ? "Saving..." : "Create Budget"}
                </motion.button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MobileLayout>
  );
};

export default Budgets;
