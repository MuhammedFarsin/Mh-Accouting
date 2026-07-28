import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useCategories, useDeleteExpense, useExpenses, useUpsertExpense, type Expense } from "@/features/api";
import { fmtDate, inr, todayISO } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Check, ChevronsUpDown } from "lucide-react";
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
    } catch (e: any) { toast.error(e.message); }
  };
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">Date</Label>
          <Input type="date" value={form.expense_date} onChange={(e) => setForm({ ...form, expense_date: e.target.value })} /></div>
        <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">Payment</Label>
          <Select value={form.payment_method} onValueChange={(v) => setForm({ ...form, payment_method: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{PAY.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
          </Select></div>
      </div>
      <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">Category</Label>
        <Popover open={catOpen} onOpenChange={setCatOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" role="combobox" aria-expanded={catOpen} className="justify-between font-normal">
              <span className={cn(!form.category && "text-muted-foreground")}>{form.category || "Select category"}</span>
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
                    <CommandItem key={c.id} value={c.name} onSelect={(v) => { setForm({ ...form, category: v }); setCatOpen(false); }}>
                      <Check className={cn("h-4 w-4", form.category === c.name ? "opacity-100" : "opacity-0")} />
                      {c.name}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
      <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">Amount *</Label>
        <Input autoFocus type="number" min={0} value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} className="text-lg font-semibold" /></div>
      <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">Notes</Label>
        <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
      <div className="flex justify-end border-t border-border pt-4">
        <Button onClick={submit} disabled={upsert.isPending} className="min-w-32">{item ? "Update" : "Save Expense"}</Button>
      </div>
    </div>
  );
}

function ExpensesPage() {
  const isMobile = useIsMobile();
  const { data: exps = [], isLoading } = useExpenses();
  const del = useDeleteExpense();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("all");
  const { data: cats = [] } = useCategories();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return exps.filter((e) =>
      (cat === "all" || e.category === cat) &&
      (!t || [e.category, e.notes ?? ""].some((x) => x.toLowerCase().includes(t))),
    );
  }, [exps, q, cat]);

  const total = filtered.reduce((a, e) => a + Number(e.amount), 0);

  return (
    <div className={isMobile ? "p-4 space-y-4" : "space-y-4"}>
      <div className={isMobile ? "flex flex-col gap-2" : "flex items-center gap-3"}>
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9 bg-card" />
        </div>
        <div className={isMobile ? "flex gap-2" : "flex gap-3"}>
          <Select value={cat} onValueChange={setCat}>
            <SelectTrigger className={isMobile ? "flex-1" : "w-48"}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {cats.filter((c) => c.active !== false).map((c) => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          {!isMobile && (<Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="h-4 w-4" /> Add Expense</Button>)}
        </div>
      </div>

      <Card className="p-4 flex items-center justify-between shadow-[var(--shadow-card)]">
        <div className="text-sm text-muted-foreground">{filtered.length} expense{filtered.length !== 1 ? "s" : ""}</div>
        <div className="text-lg font-bold text-rose-700 tabular-nums">{inr(total)}</div>
      </Card>

      {isMobile ? (
        <div className="space-y-2">
          {isLoading ? <div className="text-sm text-muted-foreground">Loading…</div> :
            filtered.length === 0 ? <Empty onCta={() => { setEditing(null); setOpen(true); }} /> :
            filtered.map((e) => (
              <Card key={e.id} className="p-3 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2"><Badge variant="secondary" className="text-[10px]">{e.category}</Badge><span className="text-[11px] text-muted-foreground">{fmtDate(e.expense_date)}</span></div>
                  {e.notes && <div className="text-xs text-muted-foreground truncate mt-1">{e.notes}</div>}
                </div>
                <div className="text-right">
                  <div className="font-bold text-rose-700 tabular-nums">{inr(e.amount)}</div>
                  <div className="flex gap-1 mt-1">
                    <Button size="sm" variant="ghost" onClick={() => { setEditing(e); setOpen(true); }}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => { if (confirm("Delete?")) del.mutate(e.id); }}><Trash2 className="h-3.5 w-3.5 text-rose-600" /></Button>
                  </div>
                </div>
              </Card>
            ))}
          <Button onClick={() => { setEditing(null); setOpen(true); }} className="fixed bottom-20 right-4 h-14 w-14 rounded-full shadow-lg z-30"><Plus className="h-6 w-6" /></Button>
        </div>
      ) : (
        <Card className="p-0 overflow-hidden shadow-[var(--shadow-card)]">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-3">Date</th>
                <th className="text-left px-4 py-3">Category</th>
                <th className="text-left px-4 py-3">Notes</th>
                <th className="text-left px-4 py-3">Payment</th>
                <th className="text-right px-4 py-3">Amount</th>
                <th className="text-right px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">Loading…</td></tr> :
                filtered.length === 0 ? <tr><td colSpan={6} className="p-12"><Empty onCta={() => { setEditing(null); setOpen(true); }} /></td></tr> :
                filtered.map((e) => (
                  <tr key={e.id} className="border-t border-border hover:bg-muted/30">
                    <td className="px-4 py-3 text-muted-foreground">{fmtDate(e.expense_date)}</td>
                    <td className="px-4 py-3"><Badge variant="secondary">{e.category}</Badge></td>
                    <td className="px-4 py-3 max-w-md truncate">{e.notes || <span className="text-muted-foreground">—</span>}</td>
                    <td className="px-4 py-3 text-muted-foreground">{e.payment_method}</td>
                    <td className="px-4 py-3 text-right font-semibold text-rose-700 tabular-nums">{inr(e.amount)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => { setEditing(e); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                        <Button size="sm" variant="ghost" onClick={() => { if (confirm("Delete?")) del.mutate(e.id); }}><Trash2 className="h-4 w-4 text-rose-600" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Edit Expense" : "Add Expense"}</DialogTitle></DialogHeader>
          <ExpenseForm item={editing} onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Empty({ onCta }: { onCta: () => void }) {
  return <div className="text-center py-8"><div className="text-sm text-muted-foreground mb-3">No expenses recorded</div><Button onClick={onCta}><Plus className="h-4 w-4" /> Add Expense</Button></div>;
}
