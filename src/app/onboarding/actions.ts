"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function createShop(_: { error?: string } | null, formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const whatsapp = String(formData.get("whatsapp") ?? "").replace(/\D/g, "") || null;
  if (name.length < 2) return { error: "Informe o nome da oficina." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("create_shop", { p_name: name, p_whatsapp: whatsapp });
  if (error) return { error: "Não foi possível criar a oficina. Tente de novo." };
  redirect("/painel");
}
