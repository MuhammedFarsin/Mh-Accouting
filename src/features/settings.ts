import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type ShopDetails = {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  gstin: string;
  invoice_prefix: string;
  invoice_footer: string;
};

export type SalaryDefaults = {
  default_daily_rate: number;
  overtime_multiplier: number;
  payout_day: number; // day of month
  week_off: string;  // e.g. "Sunday"
};

export const SHOP_DEFAULTS: ShopDetails = {
  name: "Maharaja Furniture",
  tagline: "Handcrafted living",
  address: "",
  phone: "",
  email: "",
  gstin: "",
  invoice_prefix: "INV-",
  invoice_footer: "Thank you for your business!",
};

export const SALARY_DEFAULTS: SalaryDefaults = {
  default_daily_rate: 400,
  overtime_multiplier: 1.5,
  payout_day: 1,
  week_off: "Sunday",
};

export const useSetting = <T,>(key: string, fallback: T) =>
  useQuery({
    queryKey: ["settings", key],
    queryFn: async () => {
      const { data, error } = await supabase.from("settings").select("value").eq("key", key).maybeSingle();
      if (error) throw error;
      return { ...(fallback as any), ...((data?.value as any) ?? {}) } as T;
    },
  });

export const useSaveSetting = <T,>(key: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (value: T) => {
      const { error } = await supabase.from("settings").upsert(
        { key, value: value as any, updated_at: new Date().toISOString() },
        { onConflict: "key" },
      );
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings", key] }),
  });
};