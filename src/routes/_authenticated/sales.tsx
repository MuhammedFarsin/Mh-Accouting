import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Pencil, Plus, Printer, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  useDeleteSale,
  useSales,
  useUpsertSale,
  saleTotal,
  saleBalance,
  type Sale,
} from "@/features/api";
import { fmtDate, inr, todayISO } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useIsMobile } from "@/hooks/use-mobile";

export const Route = createFileRoute("/_authenticated/sales")({ component: SalesPage });

const PAY = ["Cash", "UPI", "Card", "Bank Transfer"] as const;
const STATUSES = [
  { value: "paid", label: "Paid in Full" },
  { value: "partial", label: "Partially Paid (Advance)" },
  { value: "unpaid", label: "Unpaid" },
] as const;
type PayStatus = "paid" | "partial" | "unpaid";

function SaleForm({ sale, onDone }: { sale?: Sale | null; onDone: () => void }) {
  const upsert = useUpsertSale();
  const initialStatus: PayStatus =
    (sale?.payment_status as PayStatus | undefined) ??
    (sale
      ? saleBalance(sale) <= 0
        ? "paid"
        : Number(sale.amount_paid ?? sale.advance ?? 0) > 0
          ? "partial"
          : "unpaid"
      : "paid");
  const [form, setForm] = useState({
    sale_date: sale?.sale_date ?? todayISO(),
    customer_name: sale?.customer_name ?? "",
    phone: sale?.phone ?? "",
    product_name: sale?.product_name ?? "",
    quantity: sale?.quantity ?? 1,
    unit_price: sale?.unit_price ?? 0,
    discount: sale?.discount ?? 0,
    amount_paid: Number(sale?.amount_paid ?? sale?.advance ?? 0),
    payment_method: sale?.payment_method ?? "Cash",
    payment_status: initialStatus,
    notes: sale?.notes ?? "",
  });
  const subtotal = Number(form.quantity) * Number(form.unit_price);
  const total = Math.max(0, subtotal - Number(form.discount));
  const paid =
    form.payment_status === "paid"
      ? total
      : form.payment_status === "unpaid"
        ? 0
        : Math.min(total, Number(form.amount_paid) || 0);
  const balance = Math.max(0, total - paid);

  const submit = async () => {
    if (!form.product_name.trim()) return toast.error("Product name is required");
    if (form.payment_status === "partial" && paid <= 0) return toast.error("Enter the amount paid");
    if (form.payment_status === "partial" && paid >= total)
      return toast.error("Amount paid must be less than total for a partial payment");
    try {
      const payload: any = {
        ...(sale?.id ? { id: sale.id } : {}),
        sale_date: form.sale_date,
        customer_name: form.customer_name,
        phone: form.phone,
        product_name: form.product_name,
        quantity: form.quantity,
        unit_price: form.unit_price,
        discount: form.discount,
        payment_method: form.payment_method,
        notes: form.notes,
        amount_paid: paid,
        balance_due: balance,
        payment_status: form.payment_status,
        advance: paid, // keep legacy column in sync
      };
      await upsert.mutateAsync(payload);
      toast.success(sale ? "Sale updated" : "Sale recorded");
      onDone();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const F = (k: keyof typeof form) => (v: any) => setForm({ ...form, [k]: v });

  return (
    <div className="grid gap-4">
      <Field label="Date">
        <Input
          type="date"
          value={form.sale_date}
          onChange={(e) => F("sale_date")(e.target.value)}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Customer Name (optional)">
          <Input value={form.customer_name} onChange={(e) => F("customer_name")(e.target.value)} />
        </Field>
        <Field label="Phone (optional)">
          <Input value={form.phone} onChange={(e) => F("phone")(e.target.value)} />
        </Field>
      </div>
      <Field label="Product Name *">
        <Input
          autoFocus
          value={form.product_name}
          onChange={(e) => F("product_name")(e.target.value)}
          placeholder="e.g. Teak Wood Sofa Set"
        />
      </Field>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Quantity">
          <Input
            type="number"
            min={1}
            value={form.quantity}
            onChange={(e) => F("quantity")(Number(e.target.value))}
          />
        </Field>
        <Field label="Unit Price">
          <Input
            type="number"
            min={0}
            value={form.unit_price}
            onChange={(e) => F("unit_price")(Number(e.target.value))}
          />
        </Field>
        <Field label="Discount">
          <Input
            type="number"
            min={0}
            value={form.discount}
            onChange={(e) => F("discount")(Number(e.target.value))}
          />
        </Field>
      </div>

      <div className="rounded-lg border border-border bg-muted/40 p-3 grid gap-1.5 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Subtotal</span>
          <span className="tabular-nums">{inr(subtotal)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Discount</span>
          <span className="tabular-nums">− {inr(Number(form.discount) || 0)}</span>
        </div>
        <div className="flex justify-between border-t border-border pt-1.5 font-semibold">
          <span>Grand Total</span>
          <span className="tabular-nums">{inr(total)}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Payment Status">
          <Select
            value={form.payment_status}
            onValueChange={(v) => F("payment_status")(v as PayStatus)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Payment Method">
          <Select value={form.payment_method} onValueChange={F("payment_method")}>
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
        </Field>
      </div>

      {form.payment_status === "partial" && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Amount Paid">
            <Input
              type="number"
              min={0}
              max={total}
              value={form.amount_paid}
              onChange={(e) => F("amount_paid")(Number(e.target.value))}
            />
          </Field>
          <Field label="Remaining Balance">
            <Input value={inr(balance)} readOnly className="font-semibold" />
          </Field>
        </div>
      )}
      {form.payment_status === "unpaid" && (
        <div className="rounded-md bg-amber-50 text-amber-800 text-xs px-3 py-2">
          Entire {inr(total)} will be saved as pending balance.
        </div>
      )}

      <Field label="Notes">
        <Textarea rows={2} value={form.notes} onChange={(e) => F("notes")(e.target.value)} />
      </Field>
      <div className="flex items-center justify-between border-t border-border pt-4">
        <div className="text-sm text-muted-foreground">
          Total <span className="font-semibold text-foreground">{inr(total)}</span> • Paid{" "}
          <span className="font-semibold text-foreground">{inr(paid)}</span> • Balance{" "}
          <span
            className={"font-semibold " + (balance > 0 ? "text-amber-700" : "text-emerald-700")}
          >
            {inr(balance)}
          </span>
        </div>
        <Button onClick={submit} disabled={upsert.isPending} className="min-w-32">
          {sale ? "Update Sale" : "Save Sale"}
        </Button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function printInvoice(s: Sale) {
  const total = saleTotal(s);
  const bal = saleBalance(s);
  const w = window.open("", "_blank", "width=800,height=900");
  if (!w) return;
  w.document.write(`<html><head><title>${s.invoice_no}</title>
    <style>body{font-family:system-ui,sans-serif;padding:40px;color:#222}
    h1{margin:0;color:#8b4513} .muted{color:#666;font-size:12px}
    table{width:100%;border-collapse:collapse;margin-top:24px}
    th,td{padding:10px;border-bottom:1px solid #eee;text-align:left}
    tfoot td{font-weight:bold;border-top:2px solid #333}
    .r{text-align:right}</style></head><body>
    <div style="display:flex;justify-content:space-between;align-items:flex-start">
      <div><h1>Maharaja Furniture</h1><div class="muted">Sales Invoice</div></div>
      <div class="r"><div><b>${s.invoice_no}</b></div><div class="muted">${fmtDate(s.sale_date)}</div></div>
    </div>
    <div style="margin-top:24px" class="muted">
      <div>Customer: <b style="color:#222">${s.customer_name || "-"}</b></div>
      <div>Phone: ${s.phone || "-"}</div>
    </div>
    <table>
      <thead><tr><th>Product</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Amount</th></tr></thead>
      <tbody><tr><td>${s.product_name}</td><td class="r">${s.quantity}</td><td class="r">${inr(s.unit_price)}</td><td class="r">${inr(Number(s.quantity) * Number(s.unit_price))}</td></tr></tbody>
      <tfoot>
        <tr><td colspan="3" class="r">Discount</td><td class="r">${inr(s.discount)}</td></tr>
        <tr><td colspan="3" class="r">Total</td><td class="r">${inr(total)}</td></tr>
        <tr><td colspan="3" class="r">Paid (${s.payment_method})</td><td class="r">${inr(Number(s.amount_paid ?? s.advance ?? 0))}</td></tr>
        <tr><td colspan="3" class="r">Balance</td><td class="r">${inr(bal)}</td></tr>
      </tfoot>
    </table>
    ${s.notes ? `<div style="margin-top:20px" class="muted">Notes: ${s.notes}</div>` : ""}
    <div style="margin-top:40px;text-align:center" class="muted">Thank you for your business.</div>
    <script>window.print()</script></body></html>`);
  w.document.close();
}

function SalesPage() {
  const isMobile = useIsMobile();
  const { data: sales = [], isLoading } = useSales();
  const del = useDeleteSale();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Sale | null>(null);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return sales;
    return sales.filter((s) =>
      [s.invoice_no, s.product_name, s.customer_name ?? "", s.phone ?? ""].some((x) =>
        x.toLowerCase().includes(t),
      ),
    );
  }, [sales, q]);

  const openNew = () => {
    setEditing(null);
    setOpen(true);
  };
  const openEdit = (s: Sale) => {
    setEditing(s);
    setOpen(true);
  };

  return (
    <div className={isMobile ? "p-4 space-y-4" : "space-y-4"}>
      <div className={isMobile ? "flex gap-2" : "flex items-center gap-3"}>
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search invoice, product, customer…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-9 bg-card"
          />
        </div>
        {!isMobile && (
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" /> New Sale
          </Button>
        )}
      </div>

      {isMobile ? (
        <div className="space-y-3">
          {isLoading ? (
            <div className="text-sm text-muted-foreground">Loading…</div>
          ) : filtered.length === 0 ? (
            <EmptyState label="No sales yet" cta="Record Sale" onCta={openNew} />
          ) : (
            filtered.map((s) => (
              <Card key={s.id} className="p-4">
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <div className="text-xs text-muted-foreground">
                      {s.invoice_no} • {fmtDate(s.sale_date)}
                    </div>
                    <div className="font-semibold truncate">{s.product_name}</div>
                    {s.customer_name && (
                      <div className="text-xs text-muted-foreground truncate">
                        {s.customer_name}
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-base font-bold text-emerald-700">{inr(saleTotal(s))}</div>
                    <Badge variant="secondary" className="text-[10px] mt-1">
                      {s.payment_method}
                    </Badge>
                  </div>
                </div>
                {saleBalance(s) > 0 && (
                  <div className="mt-2 text-xs text-amber-700 bg-amber-50 rounded-md px-2 py-1 inline-block">
                    Balance due: {inr(saleBalance(s))}
                  </div>
                )}
                <div className="flex gap-2 mt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => openEdit(s)}
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => printInvoice(s)}
                  >
                    <Printer className="h-3.5 w-3.5" /> Print
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (confirm("Delete this sale?")) del.mutate(s.id);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                  </Button>
                </div>
              </Card>
            ))
          )}
          <Button
            onClick={openNew}
            className="fixed bottom-20 right-4 h-14 w-14 rounded-full shadow-lg z-30"
          >
            <Plus className="h-6 w-6" />
          </Button>
        </div>
      ) : (
        <Card className="p-0 overflow-hidden shadow-[var(--shadow-card)]">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-3">Invoice</th>
                <th className="text-left px-4 py-3">Date</th>
                <th className="text-left px-4 py-3">Customer</th>
                <th className="text-left px-4 py-3">Product</th>
                <th className="text-right px-4 py-3">Qty</th>
                <th className="text-right px-4 py-3">Total</th>
                <th className="text-right px-4 py-3">Balance</th>
                <th className="text-left px-4 py-3">Pay</th>
                <th className="text-right px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-muted-foreground">
                    Loading…
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-12">
                    <EmptyState label="No sales match your search" cta="New Sale" onCta={openNew} />
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.id} className="border-t border-border hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono text-xs">{s.invoice_no}</td>
                    <td className="px-4 py-3 text-muted-foreground">{fmtDate(s.sale_date)}</td>
                    <td className="px-4 py-3">
                      {s.customer_name || <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="px-4 py-3 font-medium">{s.product_name}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{s.quantity}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {inr(saleTotal(s))}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span
                        className={saleBalance(s) > 0 ? "text-amber-700" : "text-muted-foreground"}
                      >
                        {inr(saleBalance(s))}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary" className="text-[10px]">
                        {s.payment_method}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => printInvoice(s)}>
                          <Printer className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => openEdit(s)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            if (confirm("Delete?")) del.mutate(s.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-rose-600" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Sale" : "New Sale"}</DialogTitle>
          </DialogHeader>
          <SaleForm sale={editing} onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EmptyState({ label, cta, onCta }: { label: string; cta: string; onCta: () => void }) {
  return (
    <div className="text-center py-8">
      <div className="text-sm text-muted-foreground mb-3">{label}</div>
      <Button onClick={onCta}>
        <Plus className="h-4 w-4" /> {cta}
      </Button>
    </div>
  );
}
