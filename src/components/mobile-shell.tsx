import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, ShoppingBag, Wallet, Receipt, Users, Settings as SettingsIcon } from "lucide-react";

const NAV = [
  { to: "/", label: "Home", icon: LayoutDashboard },
  { to: "/sales", label: "Sales", icon: ShoppingBag },
  { to: "/collections", label: "Dues", icon: Wallet },
  { to: "/expenses", label: "Expense", icon: Receipt },
  { to: "/employees", label: "Staff", icon: Users },
] as const;

export function MobileShell({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="h-14 px-4 flex items-center gap-3 border-b border-border bg-card">
        <div className="h-8 w-8 rounded-lg grid place-items-center text-sm font-bold text-primary-foreground" style={{ background: "var(--gradient-primary)" }}>M</div>
        <div>
          <div className="text-sm font-semibold leading-tight">Maharaja Furniture</div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Accounting</div>
        </div>
        <Link to="/settings" className="ml-auto h-9 w-9 grid place-items-center rounded-lg hover:bg-accent text-muted-foreground">
          <SettingsIcon className="h-5 w-5" />
        </Link>
      </header>

      <main className="flex-1 overflow-auto pb-24">{children}</main>

      <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-5 gap-1">
          {NAV.map((n) => {
            const isActive = n.to === "/" ? pathname === "/" : pathname.startsWith(n.to);
            const Icon = n.icon;
            return (
              <Link
                key={n.to}
                to={n.to}
                className={
                  "flex flex-col items-center gap-1 py-1.5 rounded-lg text-[11px] font-medium transition-colors " +
                  (isActive ? "text-primary" : "text-muted-foreground")
                }
              >
                <Icon className={"h-5 w-5 " + (isActive ? "text-primary" : "")} />
                {n.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
