import { motion } from "framer-motion";

interface CategoryBreakdownProps {
  data: { name: string; icon: string; amount: number; percent: number; count: number }[];
}

export function CategoryBreakdown({ data }: CategoryBreakdownProps) {
  return (
    <div className="space-y-3">
      {data.map((item, i) => (
        <motion.div
          key={item.name}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
          className="flex items-center gap-3"
        >
          <div className="w-9 h-9 rounded-lg bg-accent flex items-center justify-center text-base shrink-0">
            {item.icon}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium text-foreground">{item.name}</span>
              <span className="text-sm font-bold text-foreground">₹{item.amount.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-1.5 rounded-full bg-accent overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${item.percent}%` }}
                  transition={{ duration: 0.6, delay: i * 0.08 }}
                  className="h-full rounded-full bg-primary"
                />
              </div>
              <span className="text-[10px] text-muted-foreground font-medium w-8 text-right">
                {item.percent}%
              </span>
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
