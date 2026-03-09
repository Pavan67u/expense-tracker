interface PeriodToggleProps {
  value: "week" | "month" | "year";
  onChange: (val: "week" | "month" | "year") => void;
}

const options: { label: string; value: "week" | "month" | "year" }[] = [
  { label: "Week", value: "week" },
  { label: "Month", value: "month" },
  { label: "Year", value: "year" },
];

export function PeriodToggle({ value, onChange }: PeriodToggleProps) {
  return (
    <div className="flex bg-accent rounded-xl p-1 gap-0.5">
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all min-h-[36px] flex-1 ${
            value === opt.value
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
