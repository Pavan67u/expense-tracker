import { MobileLayout } from "@/components/expense/MobileLayout";
import { ChevronLeft, ChevronRight, Moon, Bell, Shield, Download, LogOut, Globe } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import * as api from "@/lib/api";

const USER_ID = '2';

const SettingsPage = () => {
  const navigate = useNavigate();
  const [exporting, setExporting] = useState(false);
  const [darkMode, setDarkMode] = useState(() => document.documentElement.classList.contains("dark"));
  const [notifications, setNotifications] = useState(() => localStorage.getItem("notifications") !== "false");

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem("notifications", notifications ? "true" : "false");
  }, [notifications]);

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      api.exportCsv(USER_ID);
    } catch (err) {
      console.error("Export failed", err);
      alert("Failed to export CSV. Make sure the backend is running.");
    } finally {
      setExporting(false);
    }
  };

  const handleSignOut = () => {
    if (confirm("Are you sure you want to sign out?")) {
      navigate("/sign-in");
    }
  };

  const settingsGroups = [
    {
      title: "General",
      items: [
        { icon: Globe, label: "Currency", value: "INR (₹)" },
        { icon: Moon, label: "Dark Mode", toggle: true, checked: darkMode, onToggle: () => setDarkMode(!darkMode) },
        { icon: Bell, label: "Notifications", toggle: true, checked: notifications, onToggle: () => setNotifications(!notifications) },
      ],
    },
    {
      title: "Security",
      items: [
        { icon: Shield, label: "Biometric Lock" },
      ],
    },
    {
      title: "Data",
      items: [
        { icon: Download, label: exporting ? "Exporting..." : "Export CSV", action: "export-csv" },
      ],
    },
  ];

  const handleItemClick = (item: any) => {
    if (item.action === "export-csv") {
      handleExportCsv();
    }
    if (item.onToggle) {
      item.onToggle();
    }
  };

  return (
    <MobileLayout>
      <div className="pb-4">
        <div className="flex items-center gap-3 px-5 pt-4 pb-3">
          <button onClick={() => navigate("/")} className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
            <ChevronLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground">Settings</h1>
        </div>

        {/* Profile Card */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-4 mb-5 bg-card rounded-xl border border-border/50 p-4 flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-lg font-bold text-primary-foreground">
            AS
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-foreground">Arjun Sharma</p>
            <p className="text-xs text-muted-foreground">arjun@example.com</p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </motion.div>

        {/* Settings Groups */}
        {settingsGroups.map((group, gi) => (
          <div key={group.title} className="mx-4 mb-4">
            <p className="text-xs font-semibold text-muted-foreground mb-2 px-1">{group.title}</p>
            <div className="bg-card rounded-xl border border-border/50 overflow-hidden divide-y divide-border/50">
              {group.items.map((item, i) => {
                const Icon = item.icon;
                return (
                  <motion.button
                    key={item.label}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: (gi * 3 + i) * 0.05 }}
                    onClick={() => handleItemClick(item)}
                    className="w-full flex items-center gap-3 px-4 py-3.5 text-left active:bg-accent/50 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
                      <Icon className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <span className="flex-1 text-sm font-medium text-foreground">{item.label}</span>
                    {item.value && <span className="text-xs text-muted-foreground">{item.value}</span>}
                    {item.toggle ? (
                      <div className={`w-10 h-6 rounded-full relative transition-colors ${item.checked ? "bg-primary" : "bg-primary/20"}`}>
                        <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${item.checked ? "translate-x-4" : "translate-x-0.5"}`} />
                      </div>
                    ) : (
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>
        ))}

        {/* Sign Out */}
        <div className="mx-4 mt-4">
          <button onClick={handleSignOut} className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl border border-expense/30 text-expense text-sm font-semibold active:bg-expense/10 transition-colors">
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>
    </MobileLayout>
  );
};

export default SettingsPage;
