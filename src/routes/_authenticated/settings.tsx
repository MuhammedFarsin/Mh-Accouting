import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Building2, Wallet, LogOut, Tags, Plus, Pencil, Trash2, Check, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  SALARY_DEFAULTS, SHOP_DEFAULTS,
  useSaveSetting, useSetting,
  type SalaryDefaults, type ShopDetails,
} from "@/features/settings";
import { useCategories, useUpsertCategory, useDeleteCategory } from "@/features/api";
import { toast as _toast } from "sonner";

export const Route = createFileRoute("/_authenticated/settings")({ component: SettingsPage });

function ShopTab() {
  const { data } = useSetting<ShopDetails>("shop", SHOP_DEFAULTS);
  const save = useSaveSetting<ShopDetails>("shop");
  const [f, setF] = useState<ShopDetails>(SHOP_DEFAULTS);
  useEffect(() => { if (data) setF(data); }, [data]);
  const set = (k: keyof ShopDetails, v: string) => setF({ ...f, [k]: v });
  return (
    <Card className="p-5 space-y-4">
      <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">Shop Name</Label><Input value={f.name} onChange={(e) => set("name", e.target.value)} /></div>
      <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">Tagline</Label><Input value={f.tagline} onChange={(e) => set("tagline", e.target.value)} /></div>
      <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">Address (shown on invoices)</Label><Textarea rows={2} value={f.address} onChange={(e) => set("address", e.target.value)} /></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">Phone</Label><Input value={f.phone} onChange={(e) => set("phone", e.target.value)} /></div>
        <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">Email</Label><Input type="email" value={f.email} onChange={(e) => set("email", e.target.value)} /></div>
        <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">GSTIN</Label><Input value={f.gstin} onChange={(e) => set("gstin", e.target.value)} /></div>
        <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">Invoice Prefix</Label><Input value={f.invoice_prefix} onChange={(e) => set("invoice_prefix", e.target.value)} /></div>
      </div>
      <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">Invoice Footer</Label><Textarea rows={2} value={f.invoice_footer} onChange={(e) => set("invoice_footer", e.target.value)} /></div>
      <div className="flex justify-end pt-2 border-t border-border">
        <Button disabled={save.isPending} onClick={async () => { try { await save.mutateAsync(f); toast.success("Shop details saved"); } catch (e: any) { toast.error(e.message); } }}>Save Changes</Button>
      </div>
    </Card>
  );
}

function SalaryTab() {
  const { data } = useSetting<SalaryDefaults>("salary", SALARY_DEFAULTS);
  const save = useSaveSetting<SalaryDefaults>("salary");
  const [f, setF] = useState<SalaryDefaults>(SALARY_DEFAULTS);
  useEffect(() => { if (data) setF(data); }, [data]);
  return (
    <Card className="p-5 space-y-4">
      <p className="text-xs text-muted-foreground">These are used as defaults for new employees. Per-employee rates on the Employees page always override.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">Default Daily Rate (₹)</Label>
          <Input type="number" value={f.default_daily_rate} onChange={(e) => setF({ ...f, default_daily_rate: Number(e.target.value) || 0 })} /></div>
        <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">Overtime Multiplier</Label>
          <Input type="number" step="0.1" value={f.overtime_multiplier} onChange={(e) => setF({ ...f, overtime_multiplier: Number(e.target.value) || 1 })} /></div>
        <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">Monthly Payout Day (1-28)</Label>
          <Input type="number" min={1} max={28} value={f.payout_day} onChange={(e) => setF({ ...f, payout_day: Math.max(1, Math.min(28, Number(e.target.value) || 1)) })} /></div>
        <div className="grid gap-1.5"><Label className="text-xs text-muted-foreground">Weekly Off</Label>
          <select className="rounded-md border border-input bg-background px-3 py-2 text-sm" value={f.week_off} onChange={(e) => setF({ ...f, week_off: e.target.value })}>
            {["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","None"].map((d) => <option key={d}>{d}</option>)}
          </select></div>
      </div>
      <div className="flex justify-end pt-2 border-t border-border">
        <Button disabled={save.isPending} onClick={async () => { try { await save.mutateAsync(f); toast.success("Salary defaults saved"); } catch (e: any) { toast.error(e.message); } }}>Save Changes</Button>
      </div>
    </Card>
  );
}

function AccountTab() {
  const [email, setEmail] = useState("");
  useEffect(() => { supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? "")); }, []);
  const signOut = async () => {
    await supabase.auth.signOut();
    window.location.href = "/auth";
  };
  return (
    <Card className="p-5 space-y-4">
      <div>
        <Label className="text-xs text-muted-foreground">Signed in as</Label>
        <div className="text-sm font-medium mt-1">{email || "—"}</div>
      </div>
      <Button variant="outline" onClick={signOut}><LogOut className="h-4 w-4" /> Sign out</Button>
    </Card>
  );
}

function SettingsPage() {
  const isMobile = useIsMobile();
  return (
    <div className={isMobile ? "p-4 space-y-4" : "space-y-4 max-w-3xl"}>
      <Tabs defaultValue="shop">
        <TabsList className="grid grid-cols-4 w-full sm:w-auto">
          <TabsTrigger value="shop"><Building2 className="h-4 w-4" /> Shop</TabsTrigger>
          <TabsTrigger value="categories"><Tags className="h-4 w-4" /> Categories</TabsTrigger>
          <TabsTrigger value="salary"><Wallet className="h-4 w-4" /> Salary</TabsTrigger>
          <TabsTrigger value="account"><LogOut className="h-4 w-4" /> Account</TabsTrigger>
        </TabsList>
        <TabsContent value="shop" className="mt-4"><ShopTab /></TabsContent>
        <TabsContent value="categories" className="mt-4"><CategoriesTab /></TabsContent>
        <TabsContent value="salary" className="mt-4"><SalaryTab /></TabsContent>
        <TabsContent value="account" className="mt-4"><AccountTab /></TabsContent>
      </Tabs>
    </div>
  );
}

function CategoriesTab() {
  const { data: cats = [], isLoading } = useCategories();
  const upsert = useUpsertCategory();
  const del = useDeleteCategory();
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const add = async () => {
    const n = name.trim();
    if (!n) return _toast.error("Enter a category name");
    if (cats.some((c) => c.name.toLowerCase() === n.toLowerCase())) return _toast.error("Category already exists");
    try { await upsert.mutateAsync({ name: n, active: true }); setName(""); _toast.success("Category added"); }
    catch (e: any) { _toast.error(e.message); }
  };

  const saveEdit = async (id: string) => {
    const n = editingName.trim();
    if (!n) return _toast.error("Enter a name");
    if (cats.some((c) => c.id !== id && c.name.toLowerCase() === n.toLowerCase())) {
      return _toast.error("A category with this name already exists");
    }
    try { await upsert.mutateAsync({ id, name: n }); setEditingId(null); _toast.success("Category updated"); }
    catch (e: any) { _toast.error(e.message); }
  };

  const toggle = async (id: string, active: boolean) => {
    try { await upsert.mutateAsync({ id, active }); }
    catch (e: any) { _toast.error(e.message); }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this category? Existing expenses keep their category label.")) return;
    try { await del.mutateAsync(id); _toast.success("Category deleted"); }
    catch (e: any) { _toast.error(e.message); }
  };

  return (
    <Card className="p-5 space-y-4">
      <p className="text-xs text-muted-foreground">Categories shown in the Daily Expenses form. Disabled categories are hidden from the picker but stay on past expenses.</p>
      <div className="flex gap-2">
        <Input placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") add(); }} />
        <Button onClick={add} disabled={upsert.isPending}><Plus className="h-4 w-4" /> Add</Button>
      </div>
      <div className="divide-y divide-border border border-border rounded-lg overflow-hidden">
        {isLoading ? (
          <div className="p-4 text-sm text-muted-foreground">Loading…</div>
        ) : cats.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground text-center">No categories yet</div>
        ) : cats.map((c) => (
          <div key={c.id} className="flex items-center gap-3 px-3 py-2.5">
            {editingId === c.id ? (
              <>
                <Input value={editingName} onChange={(e) => setEditingName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") saveEdit(c.id); if (e.key === "Escape") setEditingId(null); }} autoFocus className="flex-1" />
                <Button size="sm" variant="ghost" onClick={() => saveEdit(c.id)}><Check className="h-4 w-4" /></Button>
                <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}><X className="h-4 w-4" /></Button>
              </>
            ) : (
              <>
                <div className="flex-1 flex items-center gap-2">
                  <span className={"text-sm font-medium " + (c.active === false ? "text-muted-foreground line-through" : "")}>{c.name}</span>
                  {c.active === false && <Badge variant="secondary" className="text-[10px]">Disabled</Badge>}
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={c.active !== false} onCheckedChange={(v) => toggle(c.id, v)} />
                  <Button size="sm" variant="ghost" onClick={() => { setEditingId(c.id); setEditingName(c.name); }}><Pencil className="h-4 w-4" /></Button>
                  <Button size="sm" variant="ghost" onClick={() => remove(c.id)}><Trash2 className="h-4 w-4 text-rose-600" /></Button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}