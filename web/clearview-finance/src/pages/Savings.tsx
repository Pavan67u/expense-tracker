import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "@clerk/react";
import { MobileLayout } from "@/components/expense/MobileLayout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { ChevronLeft, Plus, X, Trash2, Target } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const Savings = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isLoaded } = useUser();
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    if (isLoaded && !user) {
      navigate("/sign-in");
    }
  }, [isLoaded, user, navigate]);

  const userId = user?.id;
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [currentAmount, setCurrentAmount] = useState("");
  const [deadline, setDeadline] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: goals = [], isLoading } = useQuery({
    queryKey: ["savings", userId],
    queryFn: () => (userId ? api.getSavingsGoals(userId) : Promise.resolve([])),
    enabled: !!userId,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      userId ? api.createSavingsGoal({
        name,
        target_amount: Number(targetAmount),
        current_amount: Number(currentAmount) || 0,
        deadline: deadline || undefined,
      }) : Promise.resolve({}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["savings"] });
      setShowForm(false);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => (userId ? api.deleteSavingsGoal(id) : Promise.resolve({})),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["savings"] }),
  });

  // Contribute to a savings goal
  const contributeMutation = useMutation({
    mutationFn: ({ id, addAmount }: { id: string; addAmount: number }) => {
      return api.addToSavingsGoal(id, addAmount);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["savings"] }),
  });

  function resetForm() {
    setName("");
    setTargetAmount("");
    setCurrentAmount("");
    setDeadline("");
  }

  const totalSaved = goals.reduce((s: number, g: any) => s + Number(g.current_amount || 0), 0);
  const totalTarget = goals.reduce((s: number, g: any) => s + Number(g.target_amount || 0), 0);

  return (
    <MobileLayout>
      <div className="pb-4">
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/")} className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
              <ChevronLeft className="w-5 h-5 text-foreground" />
            </button>
            <h1 className="text-lg font-bold text-foreground">Savings Goals</h1>
          </div>
          <button onClick={() => setShowForm(true)} className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <Plus className="w-5 h-5 text-primary-foreground" />
          </button>
        </div>

        {/* Summary */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-4 mb-5 bg-card rounded-xl border border-border/50 p-4">
          <p className="text-xs text-muted-foreground font-medium mb-1">Total Saved</p>
          <div className="flex items-end gap-2 mb-3">
            <span className="text-2xl font-bold text-income">₹{totalSaved.toLocaleString("en-IN")}</span>
            <span className="text-sm text-muted-foreground mb-0.5">/ ₹{totalTarget.toLocaleString("en-IN")}</span>
          </div>
          <div className="h-2 rounded-full bg-accent overflow-hidden">
            <motion.div initial={{ width: 0 }} animate={{ width: `${totalTarget > 0 ? Math.min((totalSaved / totalTarget) * 100, 100) : 0}%` }} transition={{ duration: 0.6 }} className="h-full rounded-full bg-income" />
          </div>
        </motion.div>

        {/* Goals List */}
        <div className="mx-4 space-y-3">
          {goals.map((goal: any, i: number) => {
            const pct = Number(goal.target_amount) > 0 ? Math.round((Number(goal.current_amount) / Number(goal.target_amount)) * 100) : 0;
            const isComplete = pct >= 100;
            return (
              <motion.div key={goal.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-card rounded-xl border border-border/50 p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isComplete ? "bg-income/20" : "bg-accent"}`}>
                    {isComplete ? "🎉" : <Target className="w-5 h-5 text-muted-foreground" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{goal.name}</p>
                    {goal.deadline && <p className="text-[10px] text-muted-foreground">Due {new Date(goal.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        const input = prompt("Add amount (₹):");
                        if (input && !isNaN(Number(input)) && Number(input) > 0) {
                          contributeMutation.mutate({ id: String(goal.id), addAmount: Number(input) });
                        }
                      }}
                      className="w-7 h-7 rounded-lg bg-income/10 flex items-center justify-center text-xs font-bold text-income"
                    >
                      +
                    </button>
                    <button onClick={() => deleteMutation.mutate(String(goal.id))} className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center">
                      <Trash2 className="w-3 h-3 text-muted-foreground" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-bold text-foreground">₹{Number(goal.current_amount).toLocaleString("en-IN")}</span>
                  <span className="text-[10px] text-muted-foreground">of ₹{Number(goal.target_amount).toLocaleString("en-IN")}</span>
                </div>
                <div className="h-1.5 rounded-full bg-accent overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(pct, 100)}%` }} transition={{ duration: 0.5, delay: i * 0.1 }} className={`h-full rounded-full ${isComplete ? "bg-income" : "bg-primary"}`} />
                </div>
                <p className={`text-[10px] font-semibold mt-1 ${isComplete ? "text-income" : "text-muted-foreground"}`}>{pct}% {isComplete ? "🎉 Complete!" : "saved"}</p>
              </motion.div>
            );
          })}
          {!isLoading && goals.length === 0 && (
            <div className="py-10 text-center">
              <p className="text-3xl mb-2">🎯</p>
              <p className="text-sm font-semibold text-foreground">No savings goals yet</p>
              <p className="text-xs text-muted-foreground mt-1">Create a goal to start saving!</p>
            </div>
          )}
        </div>

        {/* Create Modal */}
        <AnimatePresence>
          {showForm && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
              <motion.div initial={{ y: 300 }} animate={{ y: 0 }} exit={{ y: 300 }} className="w-full max-w-[430px] bg-card rounded-t-3xl p-5 space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-base font-bold text-foreground">New Savings Goal</h2>
                  <button onClick={() => { setShowForm(false); resetForm(); }}><X className="w-5 h-5 text-muted-foreground" /></button>
                </div>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Goal name (e.g., Emergency Fund)" className="w-full bg-accent rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none" />
                <input type="number" value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} placeholder="Target amount (₹)" className="w-full bg-accent rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none" />
                <input type="number" value={currentAmount} onChange={(e) => setCurrentAmount(e.target.value)} placeholder="Already saved (₹) — optional" className="w-full bg-accent rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none" />
                <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="w-full bg-accent rounded-xl px-4 py-3 text-sm text-foreground outline-none" />
                <motion.button whileTap={{ scale: 0.97 }} disabled={saving || !name || !targetAmount} onClick={() => { setSaving(true); createMutation.mutate(); setSaving(false); }} className="w-full py-4 rounded-2xl bg-primary text-primary-foreground text-base font-bold shadow-lg disabled:opacity-50">
                  {saving ? "Saving..." : "Create Goal"}
                </motion.button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MobileLayout>
  );
};

export default Savings;
