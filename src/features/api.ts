import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { monthStartISO, todayISO } from "@/lib/format";

/* ------------ Types ------------ */
export type Sale = {
  id: string;
  invoice_no: string;
  sale_date: string;
  customer_name: string | null;
  phone: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  discount: number;
  advance: number;
  amount_paid: number;
  balance_due: number;
  payment_status: "paid" | "partial" | "unpaid";
  payment_method: string;
  notes: string | null;
  created_at: string;
};
export type Expense = {
  id: string;
  expense_date: string;
  category: string;
  amount: number;
  payment_method: string;
  notes: string | null;
  created_at: string;
};
export type Employee = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  joining_date: string;
  active: boolean;
  wage_type: "daily" | "piece";
  daily_rate: number;
};
export const saleTotal = (s: Pick<Sale, "quantity" | "unit_price" | "discount">) =>
  Number(s.quantity) * Number(s.unit_price) - Number(s.discount);
export const saleBalance = (
  s: Pick<Sale, "quantity" | "unit_price" | "discount"> & {
    amount_paid?: number;
    advance?: number;
  },
) => saleTotal(s) - Number(s.amount_paid ?? s.advance ?? 0);

/* ------------ Sales ------------ */
export const useSales = (limit = 500) =>
  useQuery({
    queryKey: ["sales", limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sales")
        .select("*")
        .order("sale_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as Sale[];
    },
  });

export const useUpsertSale = () => {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: Partial<Sale> & { id?: string }) => {
      const { id, invoice_no: _iv, created_at: _c, ...rest } = input as any;

      console.log("Saving to:", import.meta.env.VITE_SUPABASE_URL);
      console.log("Payload:", rest);

      if (id) {
        const { data, error } = await supabase.from("sales").update(rest).eq("id", id).select();

        console.log("Update:", data, error);

        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("sales").insert(rest).select();

        console.log("Insert:", data, error);

        if (error) throw error;
      }
    },

    onSuccess: () => qc.invalidateQueries({ queryKey: ["sales"] }),
  });
};

export const useDeleteSale = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("sales").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sales"] }),
  });
};

/* ------------ Collections ------------ */
export const useCollections = () =>
  useQuery({
    queryKey: ["collections"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sales")
        .select("*")
        .gt("balance_due", 0)
        .order("sale_date", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Sale[];
    },
  });

export const useCollectPayment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ sale, amount }: { sale: Sale; amount: number }) => {
      const total = saleTotal(sale);
      const newPaid = Math.min(total, Number(sale.amount_paid ?? 0) + Number(amount));
      const newBalance = Math.max(0, total - newPaid);
      const status = newBalance <= 0 ? "paid" : newPaid > 0 ? "partial" : "unpaid";
      const { error } = await supabase
        .from("sales")
        .update({
          amount_paid: newPaid,
          balance_due: newBalance,
          payment_status: status,
          advance: newPaid,
        })
        .eq("id", sale.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sales"] });
      qc.invalidateQueries({ queryKey: ["collections"] });
    },
  });
};

/* ------------ Expenses ------------ */
export const useExpenses = (limit = 500) =>
  useQuery({
    queryKey: ["expenses", limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("expenses")
        .select("*")
        .order("expense_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as Expense[];
    },
  });

export const useCategories = () =>
  useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("expense_categories").select("*").order("name");
      if (error) throw error;
      return (data ?? []) as { id: string; name: string; active: boolean }[];
    },
  });

export const useUpsertCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id?: string; name?: string; active?: boolean }) => {
      const { id, ...rest } = input;
      if (id) {
        const { error } = await supabase.from("expense_categories").update(rest).eq("id", id);
        if (error) throw error;
      } else {
        if (!rest.name) throw new Error("Name is required");
        const { error } = await supabase.from("expense_categories").insert({
          name: rest.name,
          ...(rest.active !== undefined ? { active: rest.active } : {}),
        });
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["categories"] }),
  });
};

export const useDeleteCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("expense_categories").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["categories"] }),
  });
};

export const useUpsertExpense = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<Expense> & { id?: string }) => {
      const { id, created_at: _c, ...rest } = input as any;
      if (id) {
        const { error } = await supabase.from("expenses").update(rest).eq("id", id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("expenses").insert(rest);
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expenses"] }),
  });
};

export const useDeleteExpense = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("expenses").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expenses"] }),
  });
};

/* ------------ Employees ------------ */
export const useEmployees = () =>
  useQuery({
    queryKey: ["employees"],
    queryFn: async () => {
      const { data, error } = await supabase.from("employees").select("*").order("name");
      if (error) throw error;
      return (data ?? []) as Employee[];
    },
  });

export const useUpsertEmployee = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<Employee> & { id?: string }) => {
      const { id, ...rest } = input as any;
      if (id) {
        const { error } = await supabase.from("employees").update(rest).eq("id", id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("employees").insert(rest);
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employees"] }),
  });
};

export const useDeleteEmployee = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("employees").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employees"] }),
  });
};

/* ------------ Dashboard ------------ */
export const useDashboard = () =>
  useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const today = todayISO();
      const mStart = monthStartISO();
      console.log("Today:", today);
      console.log("Month Start:", mStart);
      const [salesRes, expRes] = await Promise.all([
        supabase
          .from("sales")
          .select("sale_date, quantity, unit_price, discount, advance")
          .gte("sale_date", mStart),
        supabase.from("expenses").select("expense_date, amount").gte("expense_date", mStart),
      ]);
      if (salesRes.error) throw salesRes.error;
      if (expRes.error) throw expRes.error;
      const sales = salesRes.data ?? [];
      const expenses = expRes.data ?? [];

      const todaySales = sales
        .filter((s: any) => s.sale_date === today)
        .reduce((a: number, s: any) => a + saleTotal(s), 0);
      const todayExp = expenses
        .filter((e: any) => e.expense_date === today)
        .reduce((a: number, e: any) => a + Number(e.amount), 0);
      const monthSales = sales.reduce((a: number, s: any) => a + saleTotal(s), 0);
      const monthExp = expenses.reduce((a: number, e: any) => a + Number(e.amount), 0);

      // Build 14-day time series
      const days: { date: string; sales: number; expenses: number }[] = [];
      for (let i = 13; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const iso = d.toISOString().slice(0, 10);
        days.push({
          date: iso,
          sales: sales
            .filter((s: any) => s.sale_date === iso)
            .reduce((a: number, s: any) => a + saleTotal(s), 0),
          expenses: expenses
            .filter((e: any) => e.expense_date === iso)
            .reduce((a: number, e: any) => a + Number(e.amount), 0),
        });
      }

      return {
        todaySales,
        todayExp,
        todayProfit: todaySales - todayExp,
        monthSales,
        monthExp,
        monthProfit: monthSales - monthExp,
        cashInHand: monthSales - monthExp, // simplified
        days,
      };
    },
  });

export const useRecentTransactions = () =>
  useQuery({
    queryKey: ["recent-tx"],
    queryFn: async () => {
      const [sRes, eRes] = await Promise.all([
        supabase.from("sales").select("*").order("created_at", { ascending: false }).limit(8),
        supabase.from("expenses").select("*").order("created_at", { ascending: false }).limit(8),
      ]);
      const sales = (sRes.data ?? []).map((s: any) => ({
        type: "sale" as const,
        id: s.id,
        date: s.sale_date,
        created: s.created_at,
        label: `${s.product_name}${s.customer_name ? " • " + s.customer_name : ""}`,
        amount: saleTotal(s),
      }));
      const exps = (eRes.data ?? []).map((e: any) => ({
        type: "expense" as const,
        id: e.id,
        date: e.expense_date,
        created: e.created_at,
        label: e.category + (e.notes ? " • " + e.notes : ""),
        amount: Number(e.amount),
      }));
      return [...sales, ...exps].sort((a, b) => (a.created < b.created ? 1 : -1)).slice(0, 10);
    },
  });
