"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function decideQuote(token: string, decision: "aprovado" | "recusado") {
  if (!/^[a-f0-9]{32}$/.test(token) || !["aprovado", "recusado"].includes(decision)) return { error: "Pedido inválido." };
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip");
  const supabase = await createClient();
  const { error } = await supabase.rpc("decide_quote", {
    p_token: token,
    p_decision: decision,
    p_ip: ip ?? null,
    p_user_agent: h.get("user-agent")?.slice(0, 300) ?? null,
  });
  if (error) return { error: error.message.includes("already") ? "Este orçamento já foi respondido." : "Não foi possível registrar. Tente de novo." };
  revalidatePath(`/acompanhar/${token}`);
  return { ok: true };
}
