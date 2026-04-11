import { motion } from "framer-motion";
import { getCategoryIcon } from "@/lib/sample-data";
import type { Transaction } from "@/lib/sample-data";

interface TransactionItemProps {
  transaction: Transaction;
  index?: number;
  reserveRightSpace?: boolean;
}

export function TransactionItem({ transaction, index = 0, reserveRightSpace = false }: TransactionItemProps) {
  const isIncome = transaction.type === "income";
  const dateObj = new Date(transaction.date);
  const dateStr = dateObj.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className={`flex items-center gap-3 px-4 py-3 active:bg-accent/50 transition-colors cursor-pointer ${reserveRightSpace ? "pr-12" : ""}`}
    >
      {/* Category Icon */}
      <div className="w-11 h-11 rounded-xl bg-accent flex items-center justify-center text-lg shrink-0">
        {getCategoryIcon(transaction.category)}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground truncate">{transaction.title}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs text-muted-foreground">{transaction.category}</span>
          <span className="text-muted-foreground/40">·</span>
          <span className="text-xs text-muted-foreground">{dateStr}</span>
        </div>
      </div>

      {/* Amount */}
      <div className="text-right shrink-0">
        <p className={`text-sm font-bold ${isIncome ? "text-income" : "text-expense"}`}>
          {isIncome ? "+" : "-"}₹{Math.abs(transaction.amount).toLocaleString("en-IN")}
        </p>
        {transaction.tags && transaction.tags.length > 0 && (
          <div className="flex gap-1 mt-1 justify-end">
            {transaction.tags.map(tag => (
              <span key={tag} className="text-[9px] px-1.5 py-0.5 rounded-full bg-accent text-muted-foreground font-medium">
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
