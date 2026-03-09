import { Home, BarChart3, PlusCircle, Wallet, Settings } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

const navItems = [
  { icon: Home, label: "Home", path: "/" },
  { icon: BarChart3, label: "Analytics", path: "/analytics" },
  { icon: PlusCircle, label: "Add", path: "/create", isMain: true },
  { icon: Wallet, label: "Budgets", path: "/budgets" },
  { icon: Settings, label: "Settings", path: "/settings" },
];

export function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div className="flex items-center justify-around px-4 pb-8 pt-2 bg-card border-t border-border/50">
      {navItems.map((item) => {
        const isActive = location.pathname === item.path;
        const Icon = item.icon;

        if (item.isMain) {
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className="relative -mt-6"
            >
              <motion.div
                whileTap={{ scale: 0.9 }}
                className="w-14 h-14 rounded-full bg-primary flex items-center justify-center shadow-lg shadow-primary/30"
              >
                <Icon className="w-6 h-6 text-primary-foreground" />
              </motion.div>
            </button>
          );
        }

        return (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            className="flex flex-col items-center gap-1 min-w-[48px] min-h-[44px] justify-center"
          >
            <Icon
              className={`w-5 h-5 transition-colors ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`}
            />
            <span
              className={`text-[10px] font-medium transition-colors ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`}
            >
              {item.label}
            </span>
            {isActive && (
              <motion.div
                layoutId="nav-indicator"
                className="absolute -bottom-1 w-1 h-1 rounded-full bg-primary"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
