import { useState, useEffect } from "react";
import { useUser } from "@clerk/react";
import { MobileLayout } from "@/components/expense/MobileLayout";
import { CATEGORIES } from "@/lib/sample-data";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { ChevronLeft, Calendar, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate, useParams } from "react-router-dom";

const EditTransaction = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isLoaded } = useUser();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (isLoaded && !user) {
      navigate("/sign-in");
    }
  }, [isLoaded, user, navigate]);

  const userId = user?.id;

  const { data: transaction, isLoading } = useQuery({
    queryKey: ["transaction", userId, id],
    queryFn: () => (userId && id ? api.getTransaction(userId, id) : Promise.resolve(null)),
    enabled: !!id && !!userId,
  });

  const [type, setType] = useState<"expense" | "income">("expense");
  const [amount, setAmount] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (transaction) {
      setType(transaction.type);
      setAmount(String(Math.abs(transaction.amount)));
      setTitle(transaction.title);
      setCategory(transaction.category);
      setDate(transaction.date);
    }
  }, [transaction]);

  const updateMutation = useMutation({
    mutationFn: (payload: Record<string, any>) => api.updateTransaction(id!, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      navigate("/");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.deleteTransaction(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      navigate("/");
    },
  });

  if (isLoading) {
    return (
      <MobileLayout showNav={false}>
        <div className="flex items-center justify-center h-full">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout showNav={false}>
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
              <ChevronLeft className="w-5 h-5 text-foreground" />
            </button>
            <h1 className="text-lg font-bold text-foreground">Edit Transaction</h1>
          </div>
          <button
            onClick={() => {
              if (confirmDelete) {
                deleteMutation.mutate();
              } else {
                setConfirmDelete(true);
                setTimeout(() => setConfirmDelete(false), 3000);
              }
            }}
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${confirmDelete ? "bg-expense" : "bg-expense/10"}`}
          >
            <Trash2 className={`w-4 h-4 ${confirmDelete ? "text-expense-foreground animate-pulse" : "text-expense"}`} />
          </button>
        </div>

        {/* Type Toggle */}
        <div className="px-4 mb-5">
          <div className="flex bg-accent rounded-xl p-1">
            <button onClick={() => setType("expense")} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${type === "expense" ? "bg-expense text-expense-foreground shadow-sm" : "text-muted-foreground"}`}>
              Expense
            </button>
            <button onClick={() => setType("income")} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${type === "income" ? "bg-income text-income-foreground shadow-sm" : "text-muted-foreground"}`}>
              Income
            </button>
          </div>
        </div>

        {/* Amount */}
        <div className="text-center px-4 mb-6">
          <p className="text-xs text-muted-foreground font-medium mb-2">Amount</p>
          <div className="flex items-center justify-center gap-1">
            <span className={`text-3xl font-bold ${type === "expense" ? "text-expense" : "text-income"}`}>₹</span>
            <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" className={`text-4xl font-bold bg-transparent outline-none w-40 text-center ${type === "expense" ? "text-expense" : "text-income"} placeholder:text-muted-foreground/30`} />
          </div>
        </div>

        {/* Form */}
        <div className="flex-1 bg-card rounded-t-3xl border-t border-border/50 px-5 pt-6 space-y-4">
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">Title</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Grocery shopping" className="w-full bg-accent rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:ring-2 focus:ring-primary/30 transition" />
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">Category</label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.filter(c => type === "income" ? ["Salary", "Freelance", "Investment"].includes(c.name) : !["Salary", "Freelance", "Investment"].includes(c.name)).map((cat) => (
                <button key={cat.name} onClick={() => setCategory(cat.name)} className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${category === cat.name ? "bg-primary text-primary-foreground shadow-sm" : "bg-accent text-muted-foreground"}`}>
                  <span>{cat.icon}</span>
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">Date</label>
            <div className="relative">
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-accent rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30 transition appearance-none" />
              <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">Note (optional)</label>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note..." rows={2} className="w-full bg-accent rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none resize-none focus:ring-2 focus:ring-primary/30 transition" />
          </div>

          <motion.button
            whileTap={{ scale: 0.97 }}
            disabled={saving || !amount || !title || !category}
            onClick={async () => {
              setSaving(true);
              try {
                updateMutation.mutate({
                  title,
                  amount: type === "expense" ? -Math.abs(Number(amount)) : Math.abs(Number(amount)),
                  category,
                  type,
                  notes: note || undefined,
                  transaction_date: date,
                });
              } catch (err) {
                console.error(err);
                alert("Failed to update transaction.");
              } finally {
                setSaving(false);
              }
            }}
            className={`w-full py-4 rounded-2xl text-base font-bold shadow-lg transition-colors disabled:opacity-50 ${type === "expense" ? "bg-expense text-expense-foreground shadow-expense/20" : "bg-income text-income-foreground shadow-income/20"}`}
          >
            {saving ? "Saving..." : "Update Transaction"}
          </motion.button>

          {confirmDelete && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center text-xs text-expense font-semibold">
              Tap 🗑️ again to permanently delete
            </motion.p>
          )}

          <div className="h-4" />
        </div>
      </div>
    </MobileLayout>
  );
};

export default EditTransaction;
