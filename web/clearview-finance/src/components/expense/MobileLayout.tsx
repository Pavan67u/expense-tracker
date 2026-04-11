import { ReactNode, useEffect, useMemo, useState } from "react";
import { BottomNav } from "./BottomNav";

interface MobileLayoutProps {
  children: ReactNode;
  showNav?: boolean;
}

export function MobileLayout({ children, showNav = true }: MobileLayoutProps) {
  const [now, setNow] = useState(() => new Date());
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const tick = window.setInterval(() => setNow(new Date()), 60_000);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.clearInterval(tick);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const formattedTime = useMemo(
    () => now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    [now]
  );

  return (
    <div className="flex items-center justify-center min-h-screen bg-muted/50">
      <div className="relative w-full max-w-[430px] h-[932px] max-h-screen bg-background rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col border border-border/50">
        {/* Relevant status row */}
        <div className="flex items-center justify-between px-6 pt-3 pb-1 text-xs font-semibold text-foreground">
          <span>{formattedTime}</span>
          <span className={isOnline ? "invisible" : "text-expense"}>
            Offline
          </span>
        </div>
        
        {/* Content */}
        <div className="flex-1 overflow-y-auto mobile-scroll">
          {children}
        </div>

        {/* Bottom Navigation */}
        {showNav && <BottomNav />}
      </div>
    </div>
  );
}
