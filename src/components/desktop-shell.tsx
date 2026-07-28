import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  ShoppingBag,
  Receipt,
  Users,
  Search,
  Settings as SettingsIcon,
  LogOut,
  Wallet,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/sales", label: "Sales", icon: ShoppingBag },
  { to: "/collections", label: "Collections", icon: Wallet },
  { to: "/expenses", label: "Expenses", icon: Receipt },
  { to: "/employees", label: "Employees", icon: Users },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
] as const;

export function DesktopShell({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const active = NAV.find((n) => (n.to === "/" ? pathname === "/" : pathname.startsWith(n.to)));
  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="min-h-screen w-full flex bg-background text-foreground">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 bg-sidebar text-sidebar-foreground flex flex-col border-r border-sidebar-border">
        <div className="px-5 py-5 border-b border-sidebar-border">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl grid place-items-center text-lg font-bold text-primary-foreground" style={{ background: "var(--gradient-primary)" }}>
              M
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold tracking-wide truncate">Maharaja Furniture</div>
              <div className="text-[11px] text-sidebar-foreground/60 uppercase tracking-widest">Accounting</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV.map((n) => {
            const isActive = n === active;
            const Icon = n.icon;
            return (
              <Link
                key={n.to}
                to={n.to}
                className={
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors " +
                  (isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground")
                }
              >
                <Icon className="h-4 w-4" />
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 text-[11px] text-sidebar-foreground/50 border-t border-sidebar-border">
          v1.0 • Made for the shop
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-border bg-card/60 backdrop-blur px-6 flex items-center gap-4">
          <h1 className="text-lg font-semibold tracking-tight">{active?.label ?? "Maharaja Furniture"}</h1>
          <div className="ml-auto flex items-center gap-3">
            <div className="relative">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search…" className="pl-9 w-72 bg-background" />
            </div>
            <Button variant="ghost" size="sm" onClick={signOut} title="Sign out"><LogOut className="h-4 w-4" /></Button>
          </div>
        </header>
        <main className="flex-1 overflow-auto p-6">{children}</main>
      </div>
    </div>
  );
}
