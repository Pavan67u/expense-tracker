import { MobileLayout } from "@/components/expense/MobileLayout";
import { BalanceCard } from "@/components/expense/BalanceCard";
import { TransactionItem } from "@/components/expense/TransactionItem";
import { sampleTransactions } from "@/lib/sample-data";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { Bell, Search } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

const USER_ID = '2';

const Index = () => {
  const navigate = useNavigate();
  const { data: transactions = sampleTransactions } = useQuery({
    queryKey: ['transactions', USER_ID],
    queryFn: () => api.getTransactions(USER_ID),
    staleTime: 1000 * 60 * 5,
  });

  const income = transactions
    .filter(t => t.type === "income")
    .reduce((s, t) => s + Math.abs(Number(t.amount)), 0);
  const expense = transactions
    .filter(t => t.type === "expense")
    .reduce((s, t) => s + Math.abs(Number(t.amount)), 0);
  const balance = income - expense;

  const todayStr = new Date().toISOString().slice(0, 10);
  const today = transactions.filter(t => t.date === todayStr);
  const recent = transactions.filter(t => t.date !== todayStr).slice(0, 8);

  return (
    <MobileLayout>
      <div className="pb-4">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-4">
          <div>
            <p className="text-xs text-muted-foreground font-medium">Good morning 👋</p>
            <h1 className="text-lg font-bold text-foreground">Arjun Sharma</h1>
          </div>
          <div className="flex items-center gap-2">
            <button className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
              <Search className="w-4 h-4 text-muted-foreground" />
            </button>
            <button className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center relative">
              <Bell className="w-4 h-4 text-muted-foreground" />
              <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-expense" />
            </button>
          </div>
        </div>

        {/* Balance Card */}
        <BalanceCard totalBalance={balance} income={income} expense={expense} />

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="flex gap-3 mx-4 mt-5"
        >
          {[
            { label: "Send", icon: "↗", path: "/create" },
            { label: "Receive", icon: "↙", path: "/create" },
            { label: "Budget", icon: "📊", path: "/budgets" },
            { label: "More", icon: "⚡", path: "/analytics" },
          ].map((action) => (
            <button
              key={action.label}
              onClick={() => navigate(action.path)}
              className="flex-1 flex flex-col items-center gap-1.5 py-3 rounded-xl bg-card border border-border/50 active:scale-95 transition-transform"
            >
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
              <span className="text-xs text-muted-foreground">{today.length} transactions</span>
            </div>
            <div className="bg-card mx-4 rounded-xl border border-border/50 overflow-hidden">
              {today.map((t, i) => (
                <TransactionItem key={t.id} transaction={t} index={i} />
              ))}
            </div>
          </div>
        )}

        {/* Recent Transactions */}
        <div className="mt-5">
          <div className="flex items-center justify-between px-5 mb-2">
            <h3 className="text-sm font-bold text-foreground">Recent</h3>
            <button className="text-xs font-semibold text-primary">See All</button>
          </div>
          <div className="bg-card mx-4 rounded-xl border border-border/50 overflow-hidden divide-y divide-border/50">
            {recent.map((t, i) => (
              <TransactionItem key={t.id} transaction={t} index={i} />
            ))}
          </div>
        </div>
      </div>
    </MobileLayout>
  );
};

export default Index;
