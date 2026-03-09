import { useState } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Sector } from "recharts";

interface DonutItem {
  name: string;
  icon: string;
  amount: number;
  percent: number;
  color: string;
}

interface ExpenseDonutChartProps {
  data: DonutItem[];
  total: number;
}

const COLORS = [
  "hsl(25, 80%, 55%)",   // Food
  "hsl(210, 70%, 55%)",  // Transport
  "hsl(280, 60%, 55%)",  // Rent
  "hsl(45, 80%, 50%)",   // Utilities
  "hsl(340, 70%, 55%)",  // Entertainment
  "hsl(160, 60%, 45%)",  // Shopping
  "hsl(0, 65%, 55%)",    // Health
  "hsl(200, 65%, 50%)",  // Freelance
  "hsl(120, 50%, 45%)",  // Other
];

function renderActiveShape(props: any) {
  const {
    cx, cy, innerRadius, outerRadius, startAngle, endAngle,
    fill, payload, percent,
  } = props;

  return (
    <g>
      {/* Center text */}
      <text x={cx} y={cy - 8} textAnchor="middle" fill="currentColor" className="text-foreground" fontSize={12} fontWeight={700}>
        {payload.icon} {payload.name}
      </text>
      <text x={cx} y={cy + 10} textAnchor="middle" fill="currentColor" className="text-muted-foreground" fontSize={10}>
        ₹{payload.amount.toLocaleString("en-IN")}
      </text>
      <text x={cx} y={cy + 24} textAnchor="middle" fill="currentColor" className="text-muted-foreground" fontSize={9}>
        {(percent * 100).toFixed(0)}% of total
      </text>
      {/* Active sector (slightly larger) */}
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius + 6}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        opacity={1}
      />
      {/* Inner ring */}
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius - 2}
        outerRadius={innerRadius}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        opacity={0.4}
      />
    </g>
  );
}

export function ExpenseDonutChart({ data, total }: ExpenseDonutChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);

  const chartData = data.map((d, i) => ({
    ...d,
    color: d.color || COLORS[i % COLORS.length],
  }));

  return (
    <div className="flex flex-col items-center">
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={85}
            dataKey="amount"
            nameKey="name"
            activeIndex={activeIndex}
            activeShape={renderActiveShape}
            onMouseEnter={(_, index) => setActiveIndex(index)}
            onMouseLeave={() => setActiveIndex(undefined)}
            animationBegin={0}
            animationDuration={800}
            strokeWidth={2}
            stroke="hsl(0 0% 100% / 0.1)"
          >
            {chartData.map((entry, i) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          {/* Center total when nothing hovered */}
          {activeIndex === undefined && (
            <>
              <text x="50%" y="47%" textAnchor="middle" fill="currentColor" className="text-foreground" fontSize={14} fontWeight={800}>
                ₹{total.toLocaleString("en-IN")}
              </text>
              <text x="50%" y="57%" textAnchor="middle" fill="currentColor" className="text-muted-foreground" fontSize={10}>
                Total Expense
              </text>
            </>
          )}
        </PieChart>
      </ResponsiveContainer>

      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 mt-1 px-2">
        {chartData.map((item, i) => (
          <button
            key={item.name}
            onMouseEnter={() => setActiveIndex(i)}
            onMouseLeave={() => setActiveIndex(undefined)}
            className={`flex items-center gap-1.5 text-[10px] transition-opacity ${
              activeIndex !== undefined && activeIndex !== i ? "opacity-40" : "opacity-100"
            }`}
          >
            <div className="w-2 h-2 rounded-full shrink-0" style={{ background: item.color }} />
            <span className="text-muted-foreground font-medium">{item.icon} {item.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
