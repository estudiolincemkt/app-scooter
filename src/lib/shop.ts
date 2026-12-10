import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Shop = {
  id: string;
  name: string;
  whatsapp: string | null;
  address: string | null;
  terms: string;
  review_interval_days: number;
  review_interval_km: number | null;
  logo_path: string | null;
};

/** Usuário logado + loja dele. Redireciona para login ou onboarding quando falta algo. */
export const getCurrentShop = cache(async () => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: member } = await supabase
    .from("shop_members")
    .select("role, shops(id, name, whatsapp, address, terms, review_interval_days, review_interval_km, logo_path)")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();

  const shop = member?.shops as unknown as Shop | null;
  if (!member || !shop) redirect("/onboarding");

  return {
    supabase,
    userId,
    email: (auth.claims.email as string | undefined) ?? "",
    role: member.role as "owner" | "attendant" | "technician",
    shop,
  };
});
