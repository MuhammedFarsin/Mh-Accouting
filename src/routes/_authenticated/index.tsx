import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowDownRight, ArrowUpRight, Plus, Receipt, ShoppingBag, Wallet } from "lucide-react";
import { useDashboard, useRecentTransactions } from "@/features/api";
import { fmtDate, inr } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/")({ component: Dashboard });
function StatCard({
  label,
  value,
  sub,
  tone = "default",
  icon,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "default" | "positive" | "negative";
  icon?: React.ReactNode;
}) {
  const toneClass =
    tone === "positive"
      ? "text-emerald-600"
      : tone === "negative"
        ? "text-rose-600"
        : "text-foreground";
  return (
    <Card className="p-5 shadow-[var(--shadow-card)] border-border/60">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </div>
          <div className={"mt-2 text-2xl font-bold tabular-nums " + toneClass}>{value}</div>
          {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
        </div>
        {icon && (
          <div className="h-10 w-10 rounded-lg bg-accent grid place-items-center text-accent-foreground">
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
}

function Dashboard() {
  const { data, isLoading } = useDashboard();
  const { data: recent } = useRecentTransactions();
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const c = () => setIsMobile(window.innerWidth < 900);
    c();
    window.addEventListener("resize", c);
    return () => window.removeEventListener("resize", c);
  }, []);

  if (isMobile) return <DashboardMobile data={data} recent={recent} loading={isLoading} />;
  return <DashboardDesktop data={data} recent={recent} loading={isLoading} />;
}

function DashboardDesktop({ data, recent, loading }: any) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        <StatCard
          label="Today's Sales"
          value={inr(data?.todaySales)}
          icon={<ShoppingBag className="h-5 w-5" />}
          tone="positive"
        />
        <StatCard
          label="Today's Expenses"
          value={inr(data?.todayExp)}
          icon={<Receipt className="h-5 w-5" />}
          tone="negative"
        />
        <StatCard
          label="Today's Profit"
          value={inr(data?.todayProfit)}
          tone={data?.todayProfit >= 0 ? "positive" : "negative"}
          icon={
            data?.todayProfit >= 0 ? (
              <ArrowUpRight className="h-5 w-5" />
            ) : (
              <ArrowDownRight className="h-5 w-5" />
            )
          }
        />
        <StatCard
          label="Cash in Hand"
          value={inr(data?.cashInHand)}
          icon={<Wallet className="h-5 w-5" />}
          sub="Month-to-date net"
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Monthly Sales" value={inr(data?.monthSales)} />
        <StatCard label="Monthly Expenses" value={inr(data?.monthExp)} />
        <StatCard
          label="Monthly Profit"
          value={inr(data?.monthProfit)}
          tone={data?.monthProfit >= 0 ? "positive" : "negative"}
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card className="col-span-2 p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold">Sales vs Expenses</h2>
              <p className="text-xs text-muted-foreground">Last 14 days</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.days ?? []}>
                <defs>
                  <linearGradient id="gS" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gE" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-5)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--chart-5)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d) => d.slice(5)}
                  tick={{ fontSize: 11 }}
                  stroke="var(--muted-foreground)"
                />
                <YAxis
                  tick={{ fontSize: 11 }}
                  stroke="var(--muted-foreground)"
                  tickFormatter={(v) => (v >= 1000 ? v / 1000 + "k" : v)}
                />
                <Tooltip
                  formatter={(v: any) => inr(Number(v))}
                  labelFormatter={(l) => fmtDate(l as string)}
                  contentStyle={{ borderRadius: 8, border: "1px solid var(--border)" }}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  fill="url(#gS)"
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  stroke="var(--chart-5)"
                  strokeWidth={2}
                  fill="url(#gE)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 shadow-[var(--shadow-card)]">
          <h2 className="text-sm font-semibold mb-3">Quick Actions</h2>
          <div className="grid gap-2">
            <Link to="/sales">
              <Button className="w-full justify-start" variant="default">
                <Plus className="h-4 w-4" /> New Sale
              </Button>
            </Link>
            <Link to="/expenses">
              <Button className="w-full justify-start" variant="secondary">
                <Plus className="h-4 w-4" /> Add Expense
              </Button>
            </Link>
            <Link to="/employees">
              <Button className="w-full justify-start" variant="outline">
                <Plus className="h-4 w-4" /> Add Employee
              </Button>
            </Link>
          </div>
        </Card>
      </div>

      <Card className="p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-sm font-semibold mb-3">Recent Transactions</h2>
        {loading ? (
          <div className="text-sm text-muted-foreground">Loading…</div>
        ) : (recent ?? []).length === 0 ? (
          <div className="text-sm text-muted-foreground py-8 text-center">
            No transactions yet. Add your first sale to get started.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {recent!.map((t: any) => (
              <div key={t.type + t.id} className="flex items-center py-3">
                <div
                  className={
                    "h-9 w-9 rounded-lg grid place-items-center mr-3 " +
                    (t.type === "sale"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-rose-100 text-rose-700")
                  }
                >
                  {t.type === "sale" ? (
                    <ShoppingBag className="h-4 w-4" />
                  ) : (
                    <Receipt className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{t.label}</div>
                  <div className="text-xs text-muted-foreground">{fmtDate(t.date)}</div>
                </div>
                <div
                  className={
                    "text-sm font-semibold tabular-nums " +
                    (t.type === "sale" ? "text-emerald-700" : "text-rose-700")
                  }
                >
                  {t.type === "sale" ? "+" : "-"}
                  {inr(t.amount)}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function DashboardMobile({ data, recent }: any) {
  return (
    <div className="p-4 space-y-4">
      <div
        className="rounded-2xl p-5 text-primary-foreground shadow-lg"
        style={{ background: "var(--gradient-primary)" }}
      >
        <div className="text-xs uppercase tracking-widest opacity-80">Today's Profit</div>
        <div className="mt-1 text-3xl font-bold tabular-nums">{inr(data?.todayProfit)}</div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div>
            <div className="text-[10px] uppercase opacity-70">Sales</div>
            <div className="text-lg font-semibold">{inr(data?.todaySales)}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase opacity-70">Expenses</div>
            <div className="text-lg font-semibold">{inr(data?.todayExp)}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card className="p-4">
          <div className="text-[11px] uppercase text-muted-foreground">This Month Sales</div>
          <div className="text-lg font-bold mt-1">{inr(data?.monthSales)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] uppercase text-muted-foreground">This Month Profit</div>
          <div
            className={
              "text-lg font-bold mt-1 " +
              ((data?.monthProfit ?? 0) >= 0 ? "text-emerald-600" : "text-rose-600")
            }
          >
            {inr(data?.monthProfit)}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Link to="/sales">
          <Button className="w-full h-14 text-base rounded-xl">
            <Plus className="h-5 w-5" /> New Sale
          </Button>
        </Link>
        <Link to="/expenses">
          <Button variant="secondary" className="w-full h-14 text-base rounded-xl">
            <Plus className="h-5 w-5" /> Expense
          </Button>
        </Link>
        <Link to="/employees">
          <Button variant="outline" className="w-full h-14 text-base rounded-xl">
            <Plus className="h-5 w-5" /> Employee
          </Button>
        </Link>
      </div>

      <Card className="p-4">
        <div className="text-sm font-semibold mb-2">Recent</div>
        {(recent ?? []).length === 0 ? (
          <div className="text-xs text-muted-foreground py-6 text-center">No transactions yet.</div>
        ) : (
          <div className="divide-y divide-border">
            {recent!.slice(0, 6).map((t: any) => (
              <div key={t.type + t.id} className="flex items-center py-2.5">
                <div
                  className={
                    "h-8 w-8 rounded-lg grid place-items-center mr-3 " +
                    (t.type === "sale"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-rose-100 text-rose-700")
                  }
                >
                  {t.type === "sale" ? (
                    <ShoppingBag className="h-4 w-4" />
                  ) : (
                    <Receipt className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{t.label}</div>
                  <div className="text-[11px] text-muted-foreground">{fmtDate(t.date)}</div>
                </div>
                <div
                  className={
                    "text-sm font-semibold tabular-nums " +
                    (t.type === "sale" ? "text-emerald-700" : "text-rose-700")
                  }
                >
                  {t.type === "sale" ? "+" : "-"}
                  {inr(t.amount)}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
