import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "@clerk/react";
import { MobileLayout } from "@/components/expense/MobileLayout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { ChevronLeft, Plus, X, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const Debts = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isLoaded } = useUser();
  const [showForm, setShowForm] = useState(false);
  const [personName, setPersonName] = useState("");

  useEffect(() => {
    if (isLoaded && !user) {
      navigate("/sign-in");
    }
  }, [isLoaded, user, navigate]);

  const userId = user?.id;
  const [amount, setAmount] = useState("");
  const [debtType, setDebtType] = useState<"owe" | "owed">("owe");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: debts = [], isLoading } = useQuery({
    queryKey: ["debts", userId],
    queryFn: () => (userId ? api.getDebts(userId) : Promise.resolve([])),
    enabled: !!userId,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      userId ? api.createDebt({
        person_name: personName,
        amount: Number(amount),
        type: debtType,
        description: description || undefined,
        due_date: dueDate || undefined,
      }) : Promise.resolve({}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["debts"] });
      setShowForm(false);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => (userId ? api.deleteDebt(id) : Promise.resolve({})),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["debts"] }),
  });

  function resetForm() {
    setPersonName("");
    setAmount("");
    setDebtType("owe");
    setDescription("");
    setDueDate("");
  }

  const totalOwe = debts.filter((d: any) => d.type === "owe").reduce((s: number, d: any) => s + Math.abs(Number(d.amount)), 0);
  const totalOwed = debts.filter((d: any) => d.type === "owed").reduce((s: number, d: any) => s + Math.abs(Number(d.amount)), 0);

  return (
    <MobileLayout>
      <div className="pb-4">
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/")} className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
              <ChevronLeft className="w-5 h-5 text-foreground" />
            </button>
            <h1 className="text-lg font-bold text-foreground">Debts</h1>
          </div>
          <button onClick={() => setShowForm(true)} className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <Plus className="w-5 h-5 text-primary-foreground" />
          </button>
        </div>

        {/* Summary */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-2 gap-3 mx-4 mb-5">
          <div className="bg-expense/10 rounded-xl p-3">
            <p className="text-[10px] font-semibold text-expense/70 mb-1">You Owe</p>
            <p className="text-lg font-bold text-expense">₹{totalOwe.toLocaleString("en-IN")}</p>
          </div>
          <div className="bg-income/10 rounded-xl p-3">
            <p className="text-[10px] font-semibold text-income/70 mb-1">Owed to You</p>
            <p className="text-lg font-bold text-income">₹{totalOwed.toLocaleString("en-IN")}</p>
          </div>
        </motion.div>

        {/* List */}
        <div className="mx-4 space-y-3">
          {debts.map((debt: any, i: number) => (
            <motion.div key={debt.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-card rounded-xl border border-border/50 p-4">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold ${debt.type === "owe" ? "bg-expense/10 text-expense" : "bg-income/10 text-income"}`}>
                  {debt.person_name?.charAt(0)?.toUpperCase() ?? "?"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{debt.person_name}</p>
                  <p className="text-xs text-muted-foreground">{debt.type === "owe" ? "You owe" : "Owes you"}{debt.due_date ? ` · Due ${new Date(debt.due_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : ""}</p>
                </div>
                <div className="text-right flex items-center gap-2">
                  <p className={`text-sm font-bold ${debt.type === "owe" ? "text-expense" : "text-income"}`}>
                    {debt.type === "owe" ? "-" : "+"}₹{Math.abs(Number(debt.amount)).toLocaleString("en-IN")}
                  </p>
                  <button onClick={() => deleteMutation.mutate(String(debt.id))} className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center">
                    <Trash2 className="w-3 h-3 text-muted-foreground" />
                  </button>
                </div>
              </div>
              {debt.description && <p className="text-xs text-muted-foreground mt-2 pl-[52px]">{debt.description}</p>}
            </motion.div>
          ))}
          {!isLoading && debts.length === 0 && (
            <div className="py-10 text-center">
              <p className="text-3xl mb-2">🤝</p>
              <p className="text-sm font-semibold text-foreground">No debts tracked</p>
              <p className="text-xs text-muted-foreground mt-1">Add debts you owe or are owed</p>
            </div>
          )}
        </div>

        {/* Create Modal */}
        <AnimatePresence>
          {showForm && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
              <motion.div initial={{ y: 300 }} animate={{ y: 0 }} exit={{ y: 300 }} className="w-full max-w-[430px] bg-card rounded-t-3xl p-5 space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-base font-bold text-foreground">New Debt</h2>
                  <button onClick={() => { setShowForm(false); resetForm(); }}><X className="w-5 h-5 text-muted-foreground" /></button>
                </div>

                <div className="flex bg-accent rounded-xl p-1">
                  <button onClick={() => setDebtType("owe")} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${debtType === "owe" ? "bg-expense text-expense-foreground shadow-sm" : "text-muted-foreground"}`}>I Owe</button>
                  <button onClick={() => setDebtType("owed")} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${debtType === "owed" ? "bg-income text-income-foreground shadow-sm" : "text-muted-foreground"}`}>Owed to Me</button>
                </div>

                <input type="text" value={personName} onChange={(e) => setPersonName(e.target.value)} placeholder="Person name" className="w-full bg-accent rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none" />
                <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount (₹)" className="w-full bg-accent rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none" />
                <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description (optional)" className="w-full bg-accent rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none" />
                <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full bg-accent rounded-xl px-4 py-3 text-sm text-foreground outline-none" />

                <motion.button whileTap={{ scale: 0.97 }} disabled={saving || !personName || !amount} onClick={() => { setSaving(true); createMutation.mutate(); setSaving(false); }} className="w-full py-4 rounded-2xl bg-primary text-primary-foreground text-base font-bold shadow-lg disabled:opacity-50">
                  {saving ? "Saving..." : "Add Debt"}
                </motion.button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MobileLayout>
  );
};

export default Debts;
