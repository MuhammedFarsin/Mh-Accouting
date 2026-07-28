import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { IndianRupee, Search } from "lucide-react";
import { useCollections, useCollectPayment, saleTotal, saleBalance, type Sale } from "@/features/api";
import { fmtDate, inr } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIsMobile } from "@/hooks/use-mobile";

export const Route = createFileRoute("/_authenticated/collections")({ component: CollectionsPage });

const PAY = ["Cash", "UPI", "Card", "Bank Transfer"] as const;

function CollectDialog({ sale, onClose }: { sale: Sale | null; onClose: () => void }) {
  const collect = useCollectPayment();
  const balance = sale ? saleBalance(sale) : 0;
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState<string>("Cash");

  const submit = async () => {
    if (!sale) return;
    if (amount <= 0) return toast.error("Enter an amount");
    if (amount > balance) return toast.error(`Amount cannot exceed ${inr(balance)}`);
    try {
      await collect.mutateAsync({ sale, amount });
      toast.success(amount >= balance ? "Fully paid — invoice cleared" : "Payment recorded");
      onClose();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  return (
    <Dialog open={!!sale} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Collect Payment</DialogTitle></DialogHeader>
        {sale && (
          <div className="grid gap-4">
            <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm grid gap-1">
              <div className="flex justify-between"><span className="text-muted-foreground">Invoice</span><span className="font-mono">{sale.invoice_no}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Customer</span><span>{sale.customer_name || "—"}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Total</span><span className="tabular-nums">{inr(saleTotal(sale))}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Already Paid</span><span className="tabular-nums">{inr(Number(sale.amount_paid ?? sale.advance ?? 0))}</span></div>
              <div className="flex justify-between font-semibold text-amber-700"><span>Balance Due</span><span className="tabular-nums">{inr(balance)}</span></div>
            </div>
            <div className="grid gap-1.5">
              <Label className="text-xs font-medium text-muted-foreground">Amount Received</Label>
              <Input autoFocus type="number" min={0} max={balance} value={amount || ""} onChange={(e) => setAmount(Number(e.target.value))} placeholder="0" />
              <button type="button" className="text-xs text-primary hover:underline text-left" onClick={() => setAmount(balance)}>Pay full balance ({inr(balance)})</button>
            </div>
            <div className="grid gap-1.5">
              <Label className="text-xs font-medium text-muted-foreground">Payment Method</Label>
              <Select value={method} onValueChange={setMethod}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{PAY.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <Button onClick={submit} disabled={collect.isPending} className="w-full">Record Payment</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function CollectionsPage() {
  const isMobile = useIsMobile();
  const { data: rows = [], isLoading } = useCollections();
  const [q, setQ] = useState("");
  const [active, setActive] = useState<Sale | null>(null);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return rows;
    return rows.filter((s) =>
      [s.invoice_no, s.product_name, s.customer_name ?? "", s.phone ?? ""].some((x) => x.toLowerCase().includes(t)),
    );
  }, [rows, q]);

  const totalDue = filtered.reduce((a, s) => a + saleBalance(s), 0);

  return (
    <div className={isMobile ? "p-4 space-y-4" : "space-y-4"}>
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search invoice, customer…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9 bg-card" />
        </div>
        <Card className="px-4 py-2 hidden sm:block">
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Total Outstanding</div>
          <div className="text-lg font-bold text-amber-700 tabular-nums">{inr(totalDue)}</div>
        </Card>
      </div>

      {isMobile ? (
        <div className="space-y-3">
          <Card className="p-3 flex items-center justify-between">
            <div className="text-xs text-muted-foreground">Total Outstanding</div>
            <div className="text-base font-bold text-amber-700 tabular-nums">{inr(totalDue)}</div>
          </Card>
          {isLoading ? <div className="text-sm text-muted-foreground">Loading…</div> :
            filtered.length === 0 ? <Empty /> :
            filtered.map((s) => (
              <Card key={s.id} className="p-4">
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <div className="text-xs text-muted-foreground">{s.invoice_no} • {fmtDate(s.sale_date)}</div>
                    <div className="font-semibold truncate">{s.customer_name || s.product_name}</div>
                    {s.customer_name && <div className="text-xs text-muted-foreground truncate">{s.product_name}</div>}
                  </div>
                  <Badge variant="secondary" className="text-[10px]">{s.payment_status}</Badge>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-3 text-xs">
                  <div><div className="text-muted-foreground">Total</div><div className="font-semibold tabular-nums">{inr(saleTotal(s))}</div></div>
                  <div><div className="text-muted-foreground">Paid</div><div className="font-semibold tabular-nums">{inr(Number(s.amount_paid ?? s.advance ?? 0))}</div></div>
                  <div><div className="text-muted-foreground">Due</div><div className="font-semibold tabular-nums text-amber-700">{inr(saleBalance(s))}</div></div>
                </div>
                <Button size="sm" className="mt-3 w-full" onClick={() => setActive(s)}><IndianRupee className="h-3.5 w-3.5" /> Collect Payment</Button>
              </Card>
            ))}
        </div>
      ) : (
        <Card className="p-0 overflow-hidden shadow-[var(--shadow-card)]">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-3">Invoice</th>
                <th className="text-left px-4 py-3">Date</th>
                <th className="text-left px-4 py-3">Customer</th>
                <th className="text-right px-4 py-3">Total</th>
                <th className="text-right px-4 py-3">Amount Paid</th>
                <th className="text-right px-4 py-3">Balance Due</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-right px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">Loading…</td></tr> :
                filtered.length === 0 ? <tr><td colSpan={8} className="p-12"><Empty /></td></tr> :
                filtered.map((s) => (
                  <tr key={s.id} className="border-t border-border hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono text-xs">{s.invoice_no}</td>
                    <td className="px-4 py-3 text-muted-foreground">{fmtDate(s.sale_date)}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{s.customer_name || <span className="text-muted-foreground">—</span>}</div>
                      {s.phone && <div className="text-xs text-muted-foreground">{s.phone}</div>}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{inr(saleTotal(s))}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{inr(Number(s.amount_paid ?? s.advance ?? 0))}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-amber-700">{inr(saleBalance(s))}</td>
                    <td className="px-4 py-3"><Badge variant="secondary" className="text-[10px]">{s.payment_status}</Badge></td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" onClick={() => setActive(s)}><IndianRupee className="h-3.5 w-3.5" /> Collect</Button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </Card>
      )}

      <CollectDialog sale={active} onClose={() => setActive(null)} />
    </div>
  );
}

function Empty() {
  return (
    <div className="text-center py-8">
      <div className="text-sm text-muted-foreground">🎉 No outstanding payments — all invoices are cleared.</div>
    </div>
  );
}