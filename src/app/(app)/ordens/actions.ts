"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentShop } from "@/lib/shop";
import { CHECKLIST_AREAS, DEFAULT_CHECKLIST, type ChecklistArea } from "@/lib/checklist";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/status";

export type ActionState = { error?: string; ok?: string } | null;

export async function createOrder(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase, shop, userId } = await getCurrentShop();
  const vehicleId = String(fd.get("vehicle_id") ?? "");
  const kmRaw = String(fd.get("km_in") ?? "").trim();
  const km = kmRaw ? Math.round(Number(kmRaw)) : null;
  const issue = String(fd.get("reported_issue") ?? "").trim();

  if (km !== null && (!Number.isFinite(km) || km < 0)) return { error: "Quilometragem inválida." };
  if (!issue) return { error: "Descreva o defeito relatado pelo cliente." };

  const { data: vehicle } = await supabase.from("vehicles").select("id, current_km").eq("shop_id", shop.id).eq("id", vehicleId).maybeSingle();
  if (!vehicle) return { error: "Veículo não encontrado." };

  const { data: order, error } = await supabase
    .from("service_orders")
    .insert({ shop_id: shop.id, vehicle_id: vehicle.id, km_in: km, reported_issue: issue, created_by: userId })
    .select("id")
    .single();
  if (error || !order) return { error: "Não foi possível abrir a OS." };

  const items = DEFAULT_CHECKLIST.map((c, i) => ({
    order_id: order.id,
    area: c.area,
    item: c.item,
    position: i,
    condition: fd.get(`cond_${i}`) === "avaria" ? "avaria" : "ok",
    note: String(fd.get(`note_${i}`) ?? "").trim() || null,
  }));
  await supabase.from("checklist_items").insert(items);

  if (km !== null && (vehicle.current_km === null || km > vehicle.current_km)) {
    await supabase.from("vehicles").update({ current_km: km }).eq("id", vehicle.id);
  }

  redirect(`/ordens/${order.id}?nova=1`);
}

export async function setOrderStatus(orderId: string, status: OrderStatus) {
  const { supabase, shop } = await getCurrentShop();
  if (!ORDER_STATUSES.includes(status)) return;
  await supabase.from("service_orders").update({ status }).eq("shop_id", shop.id).eq("id", orderId);
  revalidatePath(`/ordens/${orderId}`);
}

export async function uploadPhoto(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase, shop } = await getCurrentShop();
  const orderId = String(fd.get("order_id") ?? "");
  const area = String(fd.get("area") ?? "outro") as ChecklistArea;
  const file = fd.get("photo");

  if (!(file instanceof File) || file.size === 0) return { error: "Nenhuma foto recebida." };
  if (!file.type.startsWith("image/")) return { error: "O arquivo precisa ser uma imagem." };
  if (file.size > 3_500_000) return { error: "Foto grande demais." };
  if (!CHECKLIST_AREAS.includes(area)) return { error: "Área inválida." };

  const { data: order } = await supabase.from("service_orders").select("id").eq("shop_id", shop.id).eq("id", orderId).maybeSingle();
  if (!order) return { error: "OS não encontrada." };

  const path = `${shop.id}/${order.id}/${randomUUID()}.jpg`;
  const { error: upErr } = await supabase.storage.from("os-files").upload(path, file, { contentType: file.type, upsert: false });
  if (upErr) return { error: "Falha ao enviar a foto." };

  await supabase.from("order_photos").insert({ order_id: order.id, storage_path: path, caption: area });
  revalidatePath(`/ordens/${order.id}`);
  return { ok: "Foto enviada." };
}
