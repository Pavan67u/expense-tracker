import { ReactNode } from "react";
import { BottomNav } from "./BottomNav";

interface MobileLayoutProps {
  children: ReactNode;
  showNav?: boolean;
}

export function MobileLayout({ children, showNav = true }: MobileLayoutProps) {
  return (
    <div className="flex items-center justify-center min-h-screen bg-muted/50">
      <div className="relative w-full max-w-[430px] h-[932px] max-h-screen bg-background rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col border border-border/50">
        {/* Status bar mock */}
        <div className="flex items-center justify-between px-8 pt-3 pb-1 text-xs font-semibold text-foreground">
          <span>9:41</span>
          <div className="flex items-center gap-1">
            <div className="w-4 h-2.5 rounded-sm border border-foreground/60 relative">
              <div className="absolute inset-[1.5px] right-[2px] bg-foreground/60 rounded-[1px]" style={{ width: '70%' }} />
            </div>
          </div>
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
