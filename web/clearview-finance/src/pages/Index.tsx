import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "@clerk/react";
import { MobileLayout } from "@/components/expense/MobileLayout";
import { BalanceCard } from "@/components/expense/BalanceCard";
import { TransactionItem } from "@/components/expense/TransactionItem";
import { sampleTransactions } from "@/lib/sample-data";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { Bell, Search, X, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning ☀️";
  if (h < 17) return "Good afternoon 👋";
  return "Good evening 🌙";
}

const Index = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isLoaded } = useUser();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAllRecent, setShowAllRecent] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Redirect to sign-in if not authenticated
  useEffect(() => {
    if (isLoaded && !user) {
      navigate("/sign-in");
    }
  }, [isLoaded, user, navigate]);

  const userId = user?.id;
  const userEmail = user?.emailAddresses[0]?.emailAddress || "User";

  const { data: transactions = sampleTransactions } = useQuery({
    queryKey: ["transactions", userId],
    queryFn: () => (userId ? api.getTransactions(userId) : Promise.resolve(sampleTransactions)),
    enabled: !!userId,
    staleTime: 1000 * 60 * 5,
  });

  const { data: searchResults = [] } = useQuery({
    queryKey: ["search", userId, searchQuery],
    queryFn: () => (userId ? api.searchTransactions(userId, searchQuery) : Promise.resolve([])),
    enabled: searchQuery.length >= 2 && !!userId,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => (userId ? api.deleteTransaction(id, userId) : Promise.resolve({})),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      setDeletingId(null);
    },
  });

  const income = transactions
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + Math.abs(Number(t.amount)), 0);
  const expense = transactions
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + Math.abs(Number(t.amount)), 0);
  const balance = income - expense;

  const todayStr = new Date().toISOString().slice(0, 10);
  const today = transactions.filter((t) => t.date === todayStr);
  const recentAll = transactions
    .filter((t) => t.date !== todayStr)
    .sort((a, b) => b.date.localeCompare(a.date));
  const recent = showAllRecent ? recentAll : recentAll.slice(0, 8);

  return (
    <MobileLayout>
      <div className="pb-4">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-4">
          <div>
            <p className="text-xs text-muted-foreground font-medium">{getGreeting()}</p>
            <h1 className="text-lg font-bold text-foreground truncate max-w-[180px]">{userEmail}</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setSearchOpen(!searchOpen); setSearchQuery(""); }}
              className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center"
            >
              {searchOpen ? <X className="w-4 h-4 text-muted-foreground" /> : <Search className="w-4 h-4 text-muted-foreground" />}
            </button>
            <button
              onClick={() => navigate("/bills")}
              className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center relative"
            >
              <Bell className="w-4 h-4 text-muted-foreground" />
              <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-expense" />
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="px-4 mb-3 overflow-hidden">
              <input autoFocus type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search transactions..." className="w-full bg-accent rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:ring-2 focus:ring-primary/30 transition" />
              {searchQuery.length >= 2 && (
                <div className="mt-2 bg-card rounded-xl border border-border/50 overflow-hidden max-h-64 overflow-y-auto">
                  {searchResults.length > 0 ? searchResults.map((t, i) => (
                    <div key={t.id} onClick={() => navigate(`/edit/${t.id}`)} className="cursor-pointer">
                      <TransactionItem transaction={t} index={i} />
                    </div>
                  )) : (
                    <div className="py-6 text-center text-sm text-muted-foreground">No results for &ldquo;{searchQuery}&rdquo;</div>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Balance Card */}
        <BalanceCard totalBalance={balance} income={income} expense={expense} />

        {/* Quick Actions */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="flex gap-3 mx-4 mt-5">
          {[
            { label: "Add", icon: "➕", path: "/create" },
            { label: "Budget", icon: "📊", path: "/budgets" },
            { label: "Savings", icon: "🎯", path: "/savings" },
            { label: "Debts", icon: "🤝", path: "/debts" },
          ].map((action) => (
            <button key={action.label} onClick={() => navigate(action.path)} className="flex-1 flex flex-col items-center gap-1.5 py-3 rounded-xl bg-card border border-border/50 active:scale-95 transition-transform">
              <span className="text-lg">{action.icon}</span>
              <span className="text-[10px] font-semibold text-muted-foreground">{action.label}</span>
            </button>
          ))}
        </motion.div>

        {/* Today's Transactions */}
        {today.length > 0 && (
          <div className="mt-6">
            <div className="flex items-center justify-between px-5 mb-2">
              <h3 className="text-sm font-bold text-foreground">Today</h3>
              <span className="text-xs text-muted-foreground">{today.length} transaction{today.length !== 1 ? "s" : ""}</span>
            </div>
            <div className="bg-card mx-4 rounded-xl border border-border/50 overflow-hidden">
              {today.map((t, i) => (
                <div key={t.id} className="relative group">
                  <div onClick={() => navigate(`/edit/${t.id}`)} className="cursor-pointer"><TransactionItem transaction={t} index={i} reserveRightSpace /></div>
                  <button onClick={() => { if (deletingId === t.id) { deleteMutation.mutate(t.id); } else { setDeletingId(t.id); setTimeout(() => setDeletingId(null), 3000); } }} className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity w-8 h-8 rounded-lg bg-expense/10 flex items-center justify-center">
                    <Trash2 className={`w-3.5 h-3.5 ${deletingId === t.id ? "text-expense animate-pulse" : "text-muted-foreground"}`} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Transactions */}
        <div className="mt-5">
          <div className="flex items-center justify-between px-5 mb-2">
            <h3 className="text-sm font-bold text-foreground">Recent</h3>
            {recentAll.length > 8 && (
              <button onClick={() => setShowAllRecent(!showAllRecent)} className="text-xs font-semibold text-primary">
                {showAllRecent ? "Show Less" : "See All"}
              </button>
            )}
          </div>
          <div className="bg-card mx-4 rounded-xl border border-border/50 overflow-hidden divide-y divide-border/50">
            {recent.length > 0 ? recent.map((t, i) => (
              <div key={t.id} className="relative group">
                <div onClick={() => navigate(`/edit/${t.id}`)} className="cursor-pointer"><TransactionItem transaction={t} index={i} reserveRightSpace /></div>
                <button onClick={() => { if (deletingId === t.id) { deleteMutation.mutate(t.id); } else { setDeletingId(t.id); setTimeout(() => setDeletingId(null), 3000); } }} className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity w-8 h-8 rounded-lg bg-expense/10 flex items-center justify-center">
                  <Trash2 className={`w-3.5 h-3.5 ${deletingId === t.id ? "text-expense animate-pulse" : "text-muted-foreground"}`} />
                </button>
              </div>
            )) : (
              <div className="py-8 text-center text-sm text-muted-foreground">No transactions yet. Tap ➕ to add one!</div>
            )}
          </div>
        </div>

        {/* Delete confirmation toast */}
        <AnimatePresence>
          {deletingId && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-foreground text-background px-4 py-2.5 rounded-xl text-xs font-semibold shadow-lg z-50">
              Tap 🗑️ again to confirm delete
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MobileLayout>
  );
};

export default Index;
