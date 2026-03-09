export type Transaction = {
  id: string;
  title: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  date: string;
  tags?: string[];
};

export type Budget = {
  id: string;
  name: string;
  category: string;
  limit: number;
  spent: number;
};

export const CATEGORIES = [
  { name: "Food", icon: "🍕", color: "hsl(25, 80%, 55%)" },
  { name: "Transport", icon: "🚗", color: "hsl(210, 70%, 55%)" },
  { name: "Rent", icon: "🏠", color: "hsl(280, 60%, 55%)" },
  { name: "Utilities", icon: "💡", color: "hsl(45, 80%, 50%)" },
  { name: "Entertainment", icon: "🎬", color: "hsl(340, 70%, 55%)" },
  { name: "Shopping", icon: "🛍️", color: "hsl(160, 60%, 45%)" },
  { name: "Health", icon: "💊", color: "hsl(0, 65%, 55%)" },
  { name: "Salary", icon: "💰", color: "hsl(150, 55%, 42%)" },
  { name: "Freelance", icon: "💻", color: "hsl(200, 65%, 50%)" },
  { name: "Investment", icon: "📈", color: "hsl(120, 50%, 45%)" },
];

export const sampleTransactions: Transaction[] = [
  { id: "1", title: "Grocery Store", amount: -2450, type: "expense", category: "Food", date: "2026-02-17", tags: ["weekly"] },
  { id: "2", title: "Monthly Salary", amount: 85000, type: "income", category: "Salary", date: "2026-02-15" },
  { id: "3", title: "Uber Ride", amount: -350, type: "expense", category: "Transport", date: "2026-02-15" },
  { id: "4", title: "Netflix", amount: -649, type: "expense", category: "Entertainment", date: "2026-02-14", tags: ["recurring"] },
  { id: "5", title: "Electricity Bill", amount: -1800, type: "expense", category: "Utilities", date: "2026-02-13" },
  { id: "6", title: "Freelance Project", amount: 15000, type: "income", category: "Freelance", date: "2026-02-12" },
  { id: "7", title: "Restaurant Dinner", amount: -1200, type: "expense", category: "Food", date: "2026-02-11" },
  { id: "8", title: "House Rent", amount: -25000, type: "expense", category: "Rent", date: "2026-02-01" },
  { id: "9", title: "Pharmacy", amount: -580, type: "expense", category: "Health", date: "2026-02-10" },
  { id: "10", title: "Online Shopping", amount: -3200, type: "expense", category: "Shopping", date: "2026-02-09" },
  { id: "11", title: "Investment Returns", amount: 5000, type: "income", category: "Investment", date: "2026-01-28" },
  { id: "12", title: "Groceries", amount: -1800, type: "expense", category: "Food", date: "2026-01-25" },
  { id: "13", title: "Monthly Salary", amount: 85000, type: "income", category: "Salary", date: "2026-01-15" },
  { id: "14", title: "Metro Card", amount: -500, type: "expense", category: "Transport", date: "2026-01-20" },
  { id: "15", title: "Movie Tickets", amount: -800, type: "expense", category: "Entertainment", date: "2026-01-18" },
];

export const sampleBudgets: Budget[] = [
  { id: "1", name: "Groceries", category: "Food", limit: 5000, spent: 3650 },
  { id: "2", name: "Transport", category: "Transport", limit: 3000, spent: 850 },
  { id: "3", name: "Entertainment", category: "Entertainment", limit: 2000, spent: 1449 },
  { id: "4", name: "Utilities", category: "Utilities", limit: 3000, spent: 1800 },
];

export const monthlyTrend = [
  { month: "Sep", income: 85000, expense: 42000 },
  { month: "Oct", income: 90000, expense: 38000 },
  { month: "Nov", income: 85000, expense: 45000 },
  { month: "Dec", income: 95000, expense: 52000 },
  { month: "Jan", income: 90000, expense: 35100 },
  { month: "Feb", income: 100000, expense: 36029 },
];

export function getCategoryIcon(category: string): string {
  return CATEGORIES.find(c => c.name === category)?.icon ?? "📝";
}

export function getCategoryColor(category: string): string {
  return CATEGORIES.find(c => c.name === category)?.color ?? "hsl(230, 10%, 50%)";
}

export function formatCurrency(amount: number): string {
  const abs = Math.abs(amount);
  if (abs >= 100000) return `₹${(abs / 1000).toFixed(0)}K`;
  return `₹${abs.toLocaleString("en-IN")}`;
}
