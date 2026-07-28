import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Pencil, Phone, Plus, Trash2, UserCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useDeleteEmployee, useEmployees, useUpsertEmployee, type Employee } from "@/features/api";
import { fmtDate, todayISO } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useIsMobile } from "@/hooks/use-mobile";

type WageType = "daily" | "piece";
const WAGE_TYPE_LABELS: Record<WageType, string> = {
  daily: "Daily Wage",
  piece: "Piece Work",
};

export const Route = createFileRoute("/_authenticated/employees")({ component: EmpPage });

function EmpForm({ item, onDone }: { item?: Employee | null; onDone: () => void }) {
  const upsert = useUpsertEmployee();
  const [f, setF] = useState({
    name: item?.name ?? "",
    phone: item?.phone ?? "",
    address: item?.address ?? "",
    joining_date: item?.joining_date ?? todayISO(),
    active: item?.active ?? true,
    wage_type: (item?.wage_type ?? "daily") as WageType,
    daily_rate: item?.daily_rate ?? 0,
  });
  const submit = async () => {
    if (!f.name.trim()) return toast.error("Name is required");
    try {
      await upsert.mutateAsync({ ...(item?.id ? { id: item.id } : {}), ...f } as any);
      toast.success(item ? "Employee updated" : "Employee added");
      onDone();
    } catch (e: any) { toast.error(e.message); }
  };
  return (
    <div className="grid gap-4">
      <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">Name *</Label>
        <Input autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">Phone</Label><Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
        <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">Joining Date</Label><Input type="date" value={f.joining_date} onChange={(e) => setF({ ...f, joining_date: e.target.value })} /></div>
      </div>
      <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">Address</Label><Textarea rows={2} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-1.5">
          <Label className="text-xs text-muted-foreground">Wage Type</Label>
          <div className="grid grid-cols-2 gap-2">
            {(["daily", "piece"] as WageType[]).map((wt) => (
              <Button key={wt} type="button" variant={f.wage_type === wt ? "default" : "outline"} size="sm" onClick={() => setF({ ...f, wage_type: wt })}>
                {WAGE_TYPE_LABELS[wt]}
              </Button>
            ))}
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label className="text-xs text-muted-foreground">
            {f.wage_type === "daily" ? "Daily Wage (₹)" : "Daily Wage (optional)"}
          </Label>
          <Input
            type="number"
            inputMode="decimal"
            value={f.daily_rate}
            onChange={(e) => setF({ ...f, daily_rate: Number(e.target.value) || 0 })}
            disabled={f.wage_type === "piece"}
          />
        </div>
      </div>
      <div className="flex items-center justify-between rounded-lg border border-border p-3">
        <div><div className="text-sm font-medium">Active</div><div className="text-xs text-muted-foreground">Inactive employees are hidden from lists</div></div>
        <Switch checked={f.active} onCheckedChange={(v) => setF({ ...f, active: v })} />
      </div>
      <div className="flex justify-end border-t border-border pt-4">
        <Button onClick={submit} disabled={upsert.isPending} className="min-w-32">{item ? "Update" : "Save"}</Button>
      </div>
    </div>
  );
}

function EmpPage() {
  const isMobile = useIsMobile();
  const { data: emps = [], isLoading } = useEmployees();
  const del = useDeleteEmployee();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);

  return (
    <div className={isMobile ? "p-4 space-y-4" : "space-y-4"}>
      {!isMobile && (
        <div className="flex justify-between items-center">
          <div className="text-sm text-muted-foreground">{emps.length} employee{emps.length !== 1 ? "s" : ""}</div>
          <Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="h-4 w-4" /> Add Employee</Button>
        </div>
      )}
      <div className={isMobile ? "space-y-3" : "grid grid-cols-3 gap-4"}>
        {isLoading ? <div className="text-sm text-muted-foreground">Loading…</div> :
          emps.length === 0 ? (
            <Card className="p-8 text-center col-span-full">
              <UserCircle2 className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
              <div className="text-sm text-muted-foreground mb-3">No employees yet</div>
              <Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="h-4 w-4" /> Add Employee</Button>
            </Card>
          ) : emps.map((e) => (
            <Card key={e.id} className="p-4 shadow-[var(--shadow-card)]">
              <div className="flex items-start gap-3">
                <div className="h-12 w-12 rounded-full bg-accent text-accent-foreground grid place-items-center font-bold text-lg">{e.name.charAt(0).toUpperCase()}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <div className="font-semibold truncate">{e.name}</div>
                    {!e.active && <Badge variant="secondary" className="text-[10px]">Inactive</Badge>}
                  </div>
                  {e.phone && <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5"><Phone className="h-3 w-3" /> {e.phone}</div>}
                  <div className="text-xs text-muted-foreground mt-0.5">Joined {fmtDate(e.joining_date)}</div>
                </div>
              </div>
              {e.address && <div className="text-xs text-muted-foreground mt-3">{e.address}</div>}
              <div className="flex gap-2 mt-3 pt-3 border-t border-border">
                <Button size="sm" variant="outline" className="flex-1" onClick={() => { setEditing(e); setOpen(true); }}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                <Button size="sm" variant="outline" onClick={() => { if (confirm("Delete employee?")) del.mutate(e.id); }}><Trash2 className="h-3.5 w-3.5 text-rose-600" /></Button>
              </div>
            </Card>
          ))}
      </div>
      {isMobile && (
        <Button onClick={() => { setEditing(null); setOpen(true); }} className="fixed bottom-20 right-4 h-14 w-14 rounded-full shadow-lg z-30"><Plus className="h-6 w-6" /></Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Edit Employee" : "Add Employee"}</DialogTitle></DialogHeader>
          <EmpForm item={editing} onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
