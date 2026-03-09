import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight } from "lucide-react";

interface BalanceCardProps {
  totalBalance: number;
  income: number;
  expense: number;
}

export function BalanceCard({ totalBalance, income, expense }: BalanceCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mx-4 rounded-2xl bg-primary p-5 relative overflow-hidden"
    >
      {/* Decorative circles */}
      <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-primary-foreground/10" />
      <div className="absolute -right-4 top-12 w-20 h-20 rounded-full bg-primary-foreground/5" />

      <div className="relative z-10">
        <p className="text-primary-foreground/70 text-sm font-medium mb-1">Total Balance</p>
        <h2 className="text-3xl font-bold text-primary-foreground tracking-tight">
          ₹{totalBalance.toLocaleString("en-IN")}
        </h2>

        <div className="flex items-center gap-6 mt-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary-foreground/15 flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <p className="text-[10px] text-primary-foreground/60 font-medium">Income</p>
              <p className="text-sm font-semibold text-primary-foreground">
                ₹{income.toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary-foreground/15 flex items-center justify-center">
              <ArrowDownRight className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <p className="text-[10px] text-primary-foreground/60 font-medium">Expense</p>
              <p className="text-sm font-semibold text-primary-foreground">
                ₹{expense.toLocaleString("en-IN")}
              </p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
