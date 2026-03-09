import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface ExpenseAreaChartProps {
  data: { month: string; income: number; expense: number }[];
}

const INCOME_COLOR = "hsl(150, 55%, 42%)";
const EXPENSE_COLOR = "hsl(0, 70%, 58%)";

function formatAmount(val: number) {
  if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(0)}K`;
  return `₹${val}`;
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border/50 rounded-lg shadow-lg p-3 text-xs">
      <p className="font-semibold text-foreground mb-1.5">{label}</p>
      {payload.map((entry: any) => (
        <div key={entry.name} className="flex items-center gap-2 py-0.5">
          <div className="w-2 h-2 rounded-full" style={{ background: entry.color }} />
          <span className="text-muted-foreground capitalize">{entry.name}:</span>
          <span className="font-bold text-foreground">₹{Number(entry.value).toLocaleString("en-IN")}</span>
        </div>
      ))}
    </div>
  );
}

export function ExpenseAreaChart({ data }: ExpenseAreaChartProps) {
  return (
    <ResponsiveContainer width="100%" height={180}>
      <AreaChart data={data}>
        <defs>
          <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={INCOME_COLOR} stopOpacity={0.3} />
            <stop offset="95%" stopColor={INCOME_COLOR} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={EXPENSE_COLOR} stopOpacity={0.3} />
            <stop offset="95%" stopColor={EXPENSE_COLOR} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(0 0% 50% / 0.1)" vertical={false} />
        <XAxis
          dataKey="month"
          tick={{ fontSize: 10, fill: "hsl(0 0% 50%)" }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          tickFormatter={formatAmount}
          tick={{ fontSize: 9, fill: "hsl(0 0% 50%)" }}
          tickLine={false}
          axisLine={false}
          width={45}
        />
        <Tooltip content={<CustomTooltip />} />
        <Area
          type="monotone"
          dataKey="income"
          stroke={INCOME_COLOR}
          strokeWidth={2}
          fill="url(#incomeGrad)"
          dot={{ r: 3, fill: INCOME_COLOR, strokeWidth: 0 }}
          activeDot={{ r: 5, fill: INCOME_COLOR, strokeWidth: 2, stroke: "#fff" }}
          animationDuration={800}
        />
        <Area
          type="monotone"
          dataKey="expense"
          stroke={EXPENSE_COLOR}
          strokeWidth={2}
          fill="url(#expenseGrad)"
          dot={{ r: 3, fill: EXPENSE_COLOR, strokeWidth: 0 }}
          activeDot={{ r: 5, fill: EXPENSE_COLOR, strokeWidth: 2, stroke: "#fff" }}
          animationDuration={800}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
