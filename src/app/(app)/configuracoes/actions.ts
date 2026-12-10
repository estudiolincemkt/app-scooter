"use server";

import { revalidatePath } from "next/cache";
import { getCurrentShop } from "@/lib/shop";

export async function updateShop(_: { error?: string; ok?: string } | null, formData: FormData) {
  const { supabase, shop, role } = await getCurrentShop();
  if (role !== "owner") return { error: "Só o dono da oficina pode alterar as configurações." };

  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) return { error: "Informe o nome da oficina." };
  const days = Number(formData.get("review_interval_days"));
  const km = String(formData.get("review_interval_km") ?? "").trim();

  const { error } = await supabase
    .from("shops")
    .update({
      name,
      whatsapp: String(formData.get("whatsapp") ?? "").replace(/\D/g, "") || null,
      address: String(formData.get("address") ?? "").trim() || null,
      terms: String(formData.get("terms") ?? "").trim(),
      review_interval_days: Number.isFinite(days) && days > 0 ? Math.round(days) : 180,
      review_interval_km: km ? Math.round(Number(km)) || null : null,
    })
    .eq("id", shop.id);

  if (error) return { error: "Não foi possível salvar. Tente de novo." };
  revalidatePath("/", "layout");
  return { ok: "Configurações salvas." };
}
