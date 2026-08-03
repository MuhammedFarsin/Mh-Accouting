import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Pencil,
  Plus,
  Search,
  Trash2,
  Calendar,
  CreditCard,
  Tag,
  Receipt,
  ChevronDown,
  Filter,
  X,
  Check,
  ChevronsUpDown,
} from "lucide-react";
import { toast } from "sonner";
import {
  useCategories,
  useDeleteExpense,
  useExpenses,
  useUpsertExpense,
  type Expense,
} from "@/features/api";
import { fmtDate, inr, todayISO } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";

export const Route = createFileRoute("/_authenticated/expenses")({ component: ExpensesPage });

const PAY = ["Cash", "UPI", "Bank"] as const;

function ExpenseForm({ item, onDone }: { item?: Expense | null; onDone: () => void }) {
  const { data: cats = [] } = useCategories();
  const upsert = useUpsertExpense();
  const [form, setForm] = useState({
    expense_date: item?.expense_date ?? todayISO(),
    category: item?.category ?? "Miscellaneous",
    amount: item?.amount ?? 0,
    payment_method: item?.payment_method ?? "Cash",
    notes: item?.notes ?? "",
  });
  const [catOpen, setCatOpen] = useState(false);
  const activeCats = cats.filter((c) => c.active !== false);

  const submit = async () => {
    if (!form.amount || form.amount <= 0) return toast.error("Enter an amount");
    try {
      await upsert.mutateAsync({ ...(item?.id ? { id: item.id } : {}), ...form } as any);
      toast.success(item ? "Expense updated" : "Expense added");
      onDone();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-1.5">
          <Label className="text-xs text-muted-foreground">Date</Label>
          <Input
            type="date"
            value={form.expense_date}
            onChange={(e) => setForm({ ...form, expense_date: e.target.value })}
          />
        </div>
        <div className="grid gap-1.5">
          <Label className="text-xs text-muted-foreground">Payment</Label>
          <Select
            value={form.payment_method}
            onValueChange={(v) => setForm({ ...form, payment_method: v })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAY.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid gap-1.5">
        <Label className="text-xs text-muted-foreground">Category</Label>
        <Popover open={catOpen} onOpenChange={setCatOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={catOpen}
              className="justify-between font-normal"
            >
              <span className={cn(!form.category && "text-muted-foreground")}>
                {form.category || "Select category"}
              </span>
              <ChevronsUpDown className="h-4 w-4 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="p-0 w-[--radix-popover-trigger-width]" align="start">
            <Command>
              <CommandInput placeholder="Search category…" />
              <CommandList>
                <CommandEmpty>No category found.</CommandEmpty>
                <CommandGroup>
                  {activeCats.map((c) => (
                    <CommandItem
                      key={c.id}
                      value={c.name}
                      onSelect={(v) => {
                        setForm({ ...form, category: v });
                        setCatOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "h-4 w-4",
                          form.category === c.name ? "opacity-100" : "opacity-0",
                        )}
                      />
                      {c.name}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
      <div className="grid gap-1.5">
        <Label className="text-xs text-muted-foreground">Amount *</Label>
        <Input
          autoFocus
          type="number"
          min={0}
          value={form.amount}
          onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
          className="text-lg font-semibold"
        />
      </div>
      <div className="grid gap-1.5">
        <Label className="text-xs text-muted-foreground">Notes</Label>
        <Textarea
          rows={2}
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
      </div>
      <div className="flex justify-end border-t border-border pt-4">
        <Button onClick={submit} disabled={upsert.isPending} className="min-w-32">
          {item ? "Update" : "Save Expense"}
        </Button>
      </div>
    </div>
  );
}

interface ExpenseGroup {
  monthKey: string;
  monthName: string;
  total: number;
  count: number;
  expenses: Expense[];
}

function ExpensesPage() {
  const isMobile = useIsMobile();
  const { data: exps = [], isLoading } = useExpenses();
  const del = useDeleteExpense();
  const { data: cats = [] } = useCategories();

  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("all");
  const [payment, setPayment] = useState<string>("all");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);

  // Calculate Current Month metrics
  const currentMonthStats = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    const currentMonthExpenses = exps.filter((e) => {
      const d = new Date(e.expense_date);
      return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
    });

    const total = currentMonthExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
    const count = currentMonthExpenses.length;
    const highest = currentMonthExpenses.reduce(
      (max, e) => (Number(e.amount) > max ? Number(e.amount) : max),
      0,
    );

    return { total, count, highest };
  }, [exps]);

  // Filter expenses
  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return exps.filter((e) => {
      const matchesCat = cat === "all" || e.category === cat;
      const matchesPay = payment === "all" || e.payment_method === payment;
      const matchesQuery =
        !query ||
        [e.category, e.notes ?? "", e.payment_method, String(e.amount)].some((x) =>
          x.toLowerCase().includes(query),
        );

      let matchesDate = true;
      if (startDate) {
        matchesDate = matchesDate && e.expense_date >= startDate;
      }
      if (endDate) {
        matchesDate = matchesDate && e.expense_date <= endDate;
      }

      return matchesCat && matchesPay && matchesQuery && matchesDate;
    });
  }, [exps, q, cat, payment, startDate, endDate]);

  // Group expenses by Month
  const groupedMonths = useMemo(() => {
    const groups: Record<string, { monthName: string; expenses: Expense[] }> = {};

    filtered.forEach((e) => {
      const d = new Date(e.expense_date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const monthName = d.toLocaleDateString("en-US", { month: "long", year: "numeric" });

      if (!groups[key]) {
        groups[key] = { monthName, expenses: [] };
      }
      groups[key].expenses.push(e);
    });

    const sortedKeys = Object.keys(groups).sort((a, b) => b.localeCompare(a));

    return sortedKeys.map((key) => {
      const monthExpenses = groups[key].expenses.sort(
        (a, b) => new Date(b.expense_date).getTime() - new Date(a.expense_date).getTime(),
      );
      const total = monthExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
      return {
        monthKey: key,
        monthName: groups[key].monthName,
        total,
        count: monthExpenses.length,
        expenses: monthExpenses,
      } as ExpenseGroup;
    });
  }, [filtered]);

  // Default expanded accordions
  const currentMonthKey = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  }, []);

  const [expandedMonths, setExpandedMonths] = useState<string[]>([currentMonthKey]);

  // Expand all active month groups automatically on active search
  const effectiveExpandedMonths = useMemo(() => {
    if (q.trim() || startDate || endDate || cat !== "all" || payment !== "all") {
      return groupedMonths.map((g) => g.monthKey);
    }
    return expandedMonths;
  }, [q, startDate, endDate, cat, payment, groupedMonths, expandedMonths]);

  const clearFilters = () => {
    setQ("");
    setCat("all");
    setPayment("all");
    setStartDate("");
    setEndDate("");
  };

  const hasActiveFilters = q || cat !== "all" || payment !== "all" || startDate || endDate;

  return (
    <div className={cn("space-y-6 max-w-7xl mx-auto", isMobile ? "p-3 space-y-4" : "")}>
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Expenses</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Track, filter, and manage business expenditure
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
          className="shadow-sm font-medium gap-1.5 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" /> Add Expense
        </Button>
      </div>

      {/* 1. Current Month Summary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border border-border/80 bg-card/60 backdrop-blur-sm shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Current Month Total
              </span>
              <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                {inr(currentMonthStats.total)}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <Receipt className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/80 bg-card/60 backdrop-blur-sm shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Expense Count
              </span>
              <div className="text-2xl font-bold text-foreground tabular-nums">
                {currentMonthStats.count}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
              <Calendar className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Control Bar: Search & Filters */}
      <Card className="p-4 border border-border/80 shadow-sm bg-card">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col lg:flex-row gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search note, category, amount..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className="pl-9 bg-background"
              />
              {q && (
                <button
                  onClick={() => setQ("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Category & Payment Dropdowns */}
            <div className="grid grid-cols-2 sm:flex gap-2">
              <Select value={cat} onValueChange={setCat}>
                <SelectTrigger className="w-full sm:w-44 bg-background">
                  <div className="flex items-center gap-2 truncate">
                    <Tag className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <SelectValue placeholder="Category" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {cats
                    .filter((c) => c.active !== false)
                    .map((c) => (
                      <SelectItem key={c.id} value={c.name}>
                        {c.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>

              <Select value={payment} onValueChange={setPayment}>
                <SelectTrigger className="w-full sm:w-36 bg-background">
                  <div className="flex items-center gap-2 truncate">
                    <CreditCard className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <SelectValue placeholder="Payment" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Payment</SelectItem>
                  {PAY.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Date Range Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/60">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1 font-medium text-foreground">
                <Filter className="h-3.5 w-3.5" /> Date Range:
              </span>
              <div className="flex items-center gap-1.5">
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-8 text-xs w-36 bg-background"
                />
                <span>to</span>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-8 text-xs w-36 bg-background"
                />
              </div>
            </div>

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="h-8 text-xs text-muted-foreground hover:text-foreground gap-1 ml-auto"
              >
                <X className="h-3.5 w-3.5" /> Clear Filters
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Main Expenses List Accordion */}
      {isLoading ? (
        <Card className="p-12 text-center text-sm text-muted-foreground border-dashed">
          Loading expenses...
        </Card>
      ) : groupedMonths.length === 0 ? (
        <Card className="p-12 text-center border-dashed">
          <Empty
            onCta={() => {
              setEditing(null);
              setOpen(true);
            }}
          />
        </Card>
      ) : (
        <Accordion
          type="multiple"
          value={effectiveExpandedMonths}
          onValueChange={setExpandedMonths}
          className="space-y-4"
        >
          {groupedMonths.map((group) => (
            <AccordionItem
              key={group.monthKey}
              value={group.monthKey}
              className="border border-border/80 rounded-xl bg-card shadow-sm overflow-hidden px-0"
            >
              {/* 4. Custom Month Header */}
              <AccordionTrigger className="px-5 py-4 hover:bg-muted/40 hover:no-underline transition-colors [&[data-state=open]>div>div>.chevron]:rotate-180">
                <div className="flex items-center justify-between w-full pr-2 text-left">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-primary/10 text-primary">
                      <Calendar className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-base text-foreground">{group.monthName}</h3>
                      <span className="text-xs text-muted-foreground">
                        {group.count} {group.count === 1 ? "expense" : "expenses"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-base font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                        {inr(group.total)}
                      </div>
                      <span className="text-[11px] text-muted-foreground uppercase tracking-wider hidden sm:inline-block">
                        Total spent
                      </span>
                    </div>
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 chevron" />
                  </div>
                </div>
              </AccordionTrigger>

              <AccordionContent className="pt-2 pb-4 px-4 sm:px-5 border-t border-border/50 bg-muted/20">
                <div className="space-y-2.5 mt-2">
                  {group.expenses.map((e) => (
                    <Card
                      key={e.id}
                      className="p-4 border border-border/70 hover:border-border hover:shadow-md transition-all duration-150 bg-card group"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        {/* Left Side: Badge, Notes, Date, Payment */}
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge
                              variant="secondary"
                              className="font-medium text-xs px-2 py-0.5 rounded-md bg-secondary/80"
                            >
                              {e.category}
                            </Badge>
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {fmtDate(e.expense_date)}
                            </span>
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <CreditCard className="h-3 w-3" />
                              {e.payment_method}
                            </span>
                          </div>

                          {e.notes ? (
                            <p className="text-sm text-foreground font-normal break-words">
                              {e.notes}
                            </p>
                          ) : (
                            <p className="text-xs text-muted-foreground italic">No notes</p>
                          )}
                        </div>

                        {/* Right Side: Amount & Actions */}
                        <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/50">
                          <div className="text-lg font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                            {inr(e.amount)}
                          </div>

                          <div className="flex items-center gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-muted-foreground hover:text-foreground"
                              onClick={() => {
                                setEditing(e);
                                setOpen(true);
                              }}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-muted-foreground hover:text-rose-600"
                              onClick={() => {
                                if (confirm("Delete this expense?")) del.mutate(e.id);
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}

      {/* Floating Plus Button on Mobile */}
      {isMobile && (
        <Button
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
          className="fixed bottom-20 right-4 h-14 w-14 rounded-full shadow-xl z-50"
          size="icon"
        >
          <Plus className="h-6 w-6" />
        </Button>
      )}

      {/* Upsert Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Expense" : "Add Expense"}</DialogTitle>
          </DialogHeader>
          <ExpenseForm item={editing} onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Empty({ onCta }: { onCta: () => void }) {
  return (
    <div className="text-center py-8 space-y-3">
      <div className="p-3 rounded-full bg-muted w-fit mx-auto text-muted-foreground">
        <Receipt className="h-6 w-6" />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-foreground">No expenses found</h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          Try clearing your active filters or create a new expense entry.
        </p>
      </div>
      <Button onClick={onCta} size="sm" className="gap-1.5 mt-2">
        <Plus className="h-4 w-4" /> Add Expense
      </Button>
    </div>
  );
}
