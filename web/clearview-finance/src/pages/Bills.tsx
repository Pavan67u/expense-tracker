import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "@clerk/react";
import { MobileLayout } from "@/components/expense/MobileLayout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { ChevronLeft, Plus, X, Trash2, Clock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const Bills = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isLoaded } = useUser();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [frequency, setFrequency] = useState("monthly");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isLoaded && !user) {
      navigate("/sign-in");
    }
  }, [isLoaded, user, navigate]);

  const userId = user?.id;

  const { data: bills = [], isLoading } = useQuery({
    queryKey: ["bills", userId],
    queryFn: () => (userId ? api.getBills(userId) : Promise.resolve([])),
    enabled: !!userId,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      userId
        ? api.createBill({
            name,
            amount: Number(amount),
            category: category || undefined,
            due_date: dueDate || undefined,
            frequency,
          })
        : Promise.resolve({}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bills"] });
      setShowForm(false);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => (userId ? api.deleteBill(id) : Promise.resolve({})),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["bills"] }),
  });

  function resetForm() {
    setName("");
    setAmount("");
    setCategory("");
    setDueDate("");
    setFrequency("monthly");
  }

  const totalMonthly = bills.reduce((s: number, b: any) => s + Math.abs(Number(b.amount)), 0);

  function getDueStatus(dueDateStr: string) {
    if (!dueDateStr) return { label: "No due date", color: "text-muted-foreground" };
    const due = new Date(dueDateStr);
    const now = new Date();
    const diff = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (diff < 0) return { label: `${Math.abs(diff)}d overdue`, color: "text-expense" };
    if (diff <= 3) return { label: `Due in ${diff}d`, color: "text-expense" };
    if (diff <= 7) return { label: `Due in ${diff}d`, color: "text-primary" };
    return { label: `Due ${due.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`, color: "text-muted-foreground" };
  }

  return (
    <MobileLayout>
      <div className="pb-4">
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/")} className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
              <ChevronLeft className="w-5 h-5 text-foreground" />
            </button>
            <h1 className="text-lg font-bold text-foreground">Recurring Bills</h1>
          </div>
          <button onClick={() => setShowForm(true)} className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <Plus className="w-5 h-5 text-primary-foreground" />
          </button>
        </div>

        {/* Summary */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-4 mb-5 bg-card rounded-xl border border-border/50 p-4">
          <p className="text-xs text-muted-foreground font-medium mb-1">Total Monthly Bills</p>
          <p className="text-2xl font-bold text-expense">₹{totalMonthly.toLocaleString("en-IN")}</p>
          <p className="text-[10px] text-muted-foreground mt-1">{bills.length} recurring bill{bills.length !== 1 ? "s" : ""}</p>
        </motion.div>

        {/* Bills List */}
        <div className="mx-4 space-y-3">
          {bills.map((bill: any, i: number) => {
            const due = getDueStatus(bill.due_date);
            return (
              <motion.div key={bill.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-card rounded-xl border border-border/50 p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
                    <Clock className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{bill.name}</p>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-medium ${due.color}`}>{due.label}</span>
                      {bill.frequency && <span className="text-[10px] text-muted-foreground capitalize">· {bill.frequency}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-expense">₹{Math.abs(Number(bill.amount)).toLocaleString("en-IN")}</p>
                    <button onClick={() => deleteMutation.mutate(String(bill.id))} className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center">
                      <Trash2 className="w-3 h-3 text-muted-foreground" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
          {!isLoading && bills.length === 0 && (
            <div className="py-10 text-center">
              <p className="text-3xl mb-2">🔔</p>
              <p className="text-sm font-semibold text-foreground">No recurring bills</p>
              <p className="text-xs text-muted-foreground mt-1">Track your subscriptions and bills</p>
            </div>
          )}
        </div>

        {/* Create Modal */}
        <AnimatePresence>
          {showForm && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
              <motion.div initial={{ y: 300 }} animate={{ y: 0 }} exit={{ y: 300 }} className="w-full max-w-[430px] bg-card rounded-t-3xl p-5 space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-base font-bold text-foreground">New Bill</h2>
                  <button onClick={() => { setShowForm(false); resetForm(); }}><X className="w-5 h-5 text-muted-foreground" /></button>
                </div>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Bill name (e.g., Netflix)" className="w-full bg-accent rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none" />
                <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount (₹)" className="w-full bg-accent rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none" />
                <input type="text" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category (optional)" className="w-full bg-accent rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none" />
                <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full bg-accent rounded-xl px-4 py-3 text-sm text-foreground outline-none" />
                <div className="flex bg-accent rounded-xl p-1">
                  {["monthly", "weekly", "yearly"].map((f) => (
                    <button key={f} onClick={() => setFrequency(f)} className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all capitalize ${frequency === f ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}>{f}</button>
                  ))}
                </div>
                <motion.button whileTap={{ scale: 0.97 }} disabled={saving || !name || !amount} onClick={() => { setSaving(true); createMutation.mutate(); setSaving(false); }} className="w-full py-4 rounded-2xl bg-primary text-primary-foreground text-base font-bold shadow-lg disabled:opacity-50">
                  {saving ? "Saving..." : "Add Bill"}
                </motion.button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MobileLayout>
  );
};

export default Bills;
