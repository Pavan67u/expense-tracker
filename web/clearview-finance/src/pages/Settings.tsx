import { MobileLayout } from "@/components/expense/MobileLayout";
import { ChevronLeft, ChevronRight, Moon, Bell, Shield, Download, LogOut, Globe } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { useUser, useClerk } from "@clerk/react";
import * as api from "@/lib/api";

const CURRENCIES = ["INR", "USD", "EUR", "GBP", "JPY", "AUD"];

type SettingsItem = {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value?: string;
  toggle?: boolean;
  checked?: boolean;
  onToggle?: () => void;
  action?: "export-csv";
};

const SettingsPage = () => {
  const navigate = useNavigate();
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const [exporting, setExporting] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("theme") === "dark" || document.documentElement.classList.contains("dark"));
  const [notifications, setNotifications] = useState(() => localStorage.getItem("notifications") !== "false");
  const [biometricLock, setBiometricLock] = useState(() => localStorage.getItem("biometricLock") === "true");
  const [currency, setCurrency] = useState(() => localStorage.getItem("currency") || "INR");
  const [profileEmail, setProfileEmail] = useState(() => user?.emailAddresses[0]?.emailAddress || "");
  const [editingProfile, setEditingProfile] = useState(false);
  const [draftEmail, setDraftEmail] = useState(profileEmail);

  useEffect(() => {
    if (isLoaded && !user) {
      navigate("/sign-in");
    }
  }, [isLoaded, user, navigate]);

  const userId = user?.id;

  const persistPreferences = async (nextTheme: boolean, nextCurrency: string) => {
    if (!userId) return;
    try {
      setSavingPrefs(true);
      await api.updatePreferences(userId, {
        theme: nextTheme ? "dark" : "light",
        currency: nextCurrency,
      });
    } catch (err) {
      console.error("Failed to save preferences", err);
    } finally {
      setSavingPrefs(false);
    }
  };

  useEffect(() => {
    const loadPreferences = async () => {
      if (!userId) return;
      try {
        const prefs = await api.getPreferences(userId);
        if (prefs?.theme === "dark" || prefs?.theme === "light") {
          setDarkMode(prefs.theme === "dark");
        }
        if (typeof prefs?.currency === "string" && prefs.currency.trim()) {
          setCurrency(prefs.currency);
        }
      } catch (err) {
        // Preferences can be absent for first-time users.
        console.warn("Preferences unavailable, using local defaults");
      }
    };

    loadPreferences();
  }, [userId]);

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
    localStorage.setItem("currency", currency);
  }, [currency]);

  useEffect(() => {
    localStorage.setItem("notifications", notifications ? "true" : "false");
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem("biometricLock", biometricLock ? "true" : "false");
  }, [biometricLock]);

  useEffect(() => {
    localStorage.setItem("profileName", profileName);
  }, [profileName]);

  useEffect(() => {
    localStorage.setItem("profileEmail", profileEmail);
  }, [profileEmail]);

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      if (userId) api.exportCsv(userId);
    } catch (err) {
      console.error("Export failed", err);
      alert("Failed to export CSV. Make sure the backend is running.");
    } finally {
      setExporting(false);
    }
  };

  const handleCurrencyEdit = async (nextCurrency: string) => {
    if (!nextCurrency || nextCurrency === currency) return;
    setCurrency(nextCurrency);
    await persistPreferences(darkMode, nextCurrency);
  };

  const handleThemeToggle = async () => {
    const nextTheme = !darkMode;
    setDarkMode(nextTheme);
    await persistPreferences(nextTheme, currency);
  };

  const handleEditProfile = () => {
    setDraftEmail(profileEmail);
    setEditingProfile(true);
  };

  const saveProfileInline = () => {
    const cleanEmail = draftEmail.trim();
    if (!cleanEmail) return;
    setProfileEmail(cleanEmail);
    setEditingProfile(false);
  };

  const cancelProfileInline = () => {
    setDraftEmail(profileEmail);
    setEditingProfile(false);
  };

  const handleSignOut = () => {
    if (confirm("Are you sure you want to sign out?")) {
      signOut({ redirectUrl: "/sign-in" });
    }
  };

  const settingsGroups: { title: string; items: SettingsItem[] }[] = [
    {
      title: "General",
      items: [
        { icon: Globe, label: "Currency", value: `${currency} (${currency === "INR" ? "₹" : currency})` },
        { icon: Moon, label: "Dark Mode", toggle: true, checked: darkMode, onToggle: handleThemeToggle },
        { icon: Bell, label: "Notifications", toggle: true, checked: notifications, onToggle: () => setNotifications(!notifications) },
      ],
    },
    {
      title: "Security",
      items: [
        { icon: Shield, label: "Biometric Lock", toggle: true, checked: biometricLock, onToggle: () => setBiometricLock(!biometricLock) },
      ],
    },
    {
      title: "Data",
      items: [
        { icon: Download, label: exporting ? "Exporting..." : "Export CSV", action: "export-csv" },
      ],
    },
  ];

  const handleItemClick = (item: SettingsItem) => {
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
            {profileName.split(" ").map((n) => n[0] || "").join("").slice(0, 2).toUpperCase() || "US"}
          </div>
          <div className="flex-1 min-w-0">
            {editingProfile ? (
              <div className="space-y-2">
                <input
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Display name"
                  className="w-full rounded-md border border-border bg-background px-2 py-1 text-sm"
                />
                <input
                  value={draftEmail}
                  onChange={(e) => setDraftEmail(e.target.value)}
                  placeholder="Email"
                  className="w-full rounded-md border border-border bg-background px-2 py-1 text-xs"
                />
                <div className="flex items-center gap-2 flex-wrap">
                  <button onClick={saveProfileInline} className="rounded-md bg-primary px-2 py-1 text-xs text-primary-foreground">Save</button>
                  <button onClick={cancelProfileInline} className="rounded-md border border-border px-2 py-1 text-xs">Cancel</button>
                </div>
              </div>
            ) : (
              <>
                <p className="text-sm font-bold text-foreground truncate">{profileName}</p>
                <p className="text-xs text-muted-foreground truncate">{profileEmail}</p>
                {savingPrefs && <p className="text-[11px] text-muted-foreground mt-1">Saving preferences...</p>}
              </>
            )}
          </div>
          {!editingProfile && (
            <button type="button" onClick={handleEditProfile} className="p-1">
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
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
                    className="w-full flex items-center gap-3 px-4 py-3.5 text-left active:bg-accent/50 transition-colors min-w-0"
                  >
                    <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <span className="flex-1 min-w-0 pr-2 text-sm font-medium text-foreground truncate">{item.label}</span>
                    {item.label === "Currency" ? (
                      <select
                        value={currency}
                        onChange={(e) => {
                          e.stopPropagation();
                          handleCurrencyEdit(e.target.value);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="rounded-md border border-border bg-background px-2 py-1 text-xs shrink-0 max-w-[96px]"
                      >
                        {CURRENCIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    ) : item.value ? (
                      <span className="text-xs text-muted-foreground shrink-0">{item.value}</span>
                    ) : null}
                    {item.toggle ? (
                      <div className={`w-10 h-6 rounded-full relative transition-colors shrink-0 ${item.checked ? "bg-primary" : "bg-primary/20"}`}>
                        <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${item.checked ? "translate-x-4" : "translate-x-0.5"}`} />
                      </div>
                    ) : item.label !== "Currency" ? (
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    ) : null}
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
